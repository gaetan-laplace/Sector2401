/** E2 - Calibrage : joue une saison de 14 jours avec un joueur "30 min/jour" (4 connexions)
 *  sur une planete slot 4, avec les vraies fonctions de la sim.
 *  Usage : npm run balance
 *    GROWTHS=1.1,1.2        compare des coefficients de production
 *    COST_SCALES=1,10,25    compare des echelles de couts de batiments */

import { BALANCE, Balance } from "../src/balance";
import { BUILDINGS, BuildingKey, SHIPS, buildingCost } from "../src/catalog";
import { fuelCost, travelHours } from "../src/fleet";
import { catchUp, checkBuild, energyRatio, orderBuild, productionPerHour, projectedLevel, storageCap } from "../src/tick";
import { createStarterPlanet } from "../src/planet";
import { Planet } from "../src/types";

const DAY = 86_400;
const SEASON_DAYS = 14;
const CONNECT_HOURS = [7, 12, 18, 22]; // 4 connexions courtes ~ 30 min/jour

const starter = (): Planet => createStarterPlanet("p", "1-1", 4, "bot", 0);

const WEIGHTS: Partial<Record<BuildingKey, number>> = { mineMetal: 3, mineCristal: 2, synthCarburant: 1 };

/** Planete telle qu'elle sera quand toute la file sera terminee. */
function projected(p: Planet): Planet {
  const b = { ...p.buildings };
  for (const q of p.queue) b[q.building] = Math.max(b[q.building], q.toLevel);
  return { ...p, buildings: b };
}

function decide(p0: Planet, cfg: Balance): BuildingKey {
  const p = projected(p0);
  if (energyRatio(p, cfg) < 0.999) return "centraleSolaire";
  const cap = storageCap(p.buildings.entrepot, cfg);
  const ph = productionPerHour(p, cfg);
  if (ph.metal * 10 > 0.8 * cap || ph.cristal * 10 > 0.8 * cap) return "entrepot"; // ~10 h entre deux connexions
  let best: BuildingKey = "mineMetal";
  let bestScore = Infinity;
  for (const k of Object.keys(WEIGHTS) as BuildingKey[]) {
    const score = p.buildings[k] / WEIGHTS[k]!;
    if (score < bestScore) { bestScore = score; best = k; }
  }
  return best;
}

/** Temps d'amortissement (h) du prochain niveau de mine de metal : cout metal+cristal / gain metal+cristal. */
function paybackHours(p: Planet, cfg: Balance): number {
  const def = BUILDINGS.find((b) => b.key === "mineMetal")!;
  const lvl = p.buildings.mineMetal;
  const c = buildingCost(def, lvl, cfg);
  const a = productionPerHour(p, cfg);
  const up = productionPerHour({ ...p, buildings: { ...p.buildings, mineMetal: lvl + 1, centraleSolaire: 999 } }, cfg);
  const gain = up.metal - a.metal;
  return gain <= 0 ? Infinity : (c.metal + c.cristal) / gain;
}

interface Snapshot { day: number; b: Planet["buildings"]; metalH: number; cristalH: number; fuelH: number; payback: number }

function playSeason(cfg: Balance) {
  const p = starter();
  let t = 0;
  let queueEmpty = 0; // secondes passees avec la file totalement vide
  let lastDone = 0;
  let prevT = 0;
  let buildSpend = 0;
  let fleetSpend = 0;
  let fleetMetal = 0;
  const snaps: Snapshot[] = [];
  for (let day = 0; day < SEASON_DAYS; day++) {
    for (const h of CONNECT_HOURS) {
      const target = day * DAY + h * 3600;
      catchUp(p, t, target, cfg);
      t = target;
      if (p.queue.length === 0) queueEmpty += Math.max(0, t - Math.max(lastDone, prevT));
      while (p.queue.length < cfg.queueLimit) {
        const choice = decide(p, cfg);
        const r = orderBuild(p, choice, t, cfg);
        if (!r.ok) break;
        buildSpend += r.cost.metal + r.cost.cristal;
        lastDone = p.queue[p.queue.length - 1].doneAtTick;
      }
      // reserve = 2 x le prochain batiment voulu ; le surplus part en flotte
      const next = decide(p, cfg);
      const def = BUILDINGS.find((b) => b.key === next)!;
      const nc = buildingCost(def, projectedLevel(p, next), cfg);
      const sm = Math.max(0, p.stock.metal - 2 * nc.metal);
      const sc = Math.max(0, p.stock.cristal - 2 * nc.cristal);
      p.stock.metal -= sm; p.stock.cristal -= sc;
      fleetSpend += sm + sc; fleetMetal += sm;
      prevT = t;
    }
    catchUp(p, t, (day + 1) * DAY, cfg);
    t = (day + 1) * DAY;
    const ph = productionPerHour(p, cfg);
    snaps.push({ day: day + 1, b: { ...p.buildings }, metalH: ph.metal, cristalH: ph.cristal, fuelH: ph.carburant, payback: paybackHours(p, cfg) });
  }
  return { snaps, queueEmptyShare: queueEmpty / (SEASON_DAYS * DAY), buildShare: buildSpend / (buildSpend + fleetSpend), fleetMetal };
}

const f = (n: number) => Math.round(n).toLocaleString("fr-FR");
const lv = (s: Snapshot) => `${s.b.mineMetal}/${s.b.mineCristal}/${s.b.synthCarburant}`;

function compare(title: string, label: string, values: number[], make: (v: number) => Balance) {
  console.log(`=== ${title} ===`);
  console.log(`${label.padEnd(6)}| mines M/C/F j7 | j14      | metal/h j14 | amortissement mine M j7 / j14 | part batiments | flotte (cuirasses metal) | file vide`);
  for (const v of values) {
    const { snaps, queueEmptyShare, buildShare, fleetMetal } = playSeason(make(v));
    const s7 = snaps[6], s14 = snaps[13];
    console.log(
      `${String(v).padEnd(6)}| ${lv(s7).padEnd(14)} | ${lv(s14).padEnd(8)} | ${f(s14.metalH).padStart(11)} | ${(s7.payback.toFixed(1) + " h / " + s14.payback.toFixed(1) + " h").padEnd(29)} | ${((buildShare * 100).toFixed(0) + " %").padStart(14)} | ${f(fleetMetal / SHIPS.cuirasse.cout.metal).padStart(24)} | ${(queueEmptyShare * 100).toFixed(0)} %`,
    );
  }
  console.log();
}

const growths = (process.env.GROWTHS ?? "1.10,1.15,1.20").split(",").map(Number);
const scales = (process.env.COST_SCALES ?? "1,5,10,20,40").split(",").map(Number);
console.log("Joueur 30 min/jour, 4 connexions, 1 planete slot 4, 14 jours\n");
compare(`Coefficient de production g (couts de batiments x${BALANCE.buildingCostScale})`, "g", growths, (g) => ({ ...BALANCE, productionGrowth: g }));
compare("Echelle de couts de batiments (g = valeur retenue)", "x", scales, (k) => ({ ...BALANCE, buildingCostScale: k }));

console.log(`=== Detail jour par jour (valeurs de balance.ts : g = ${BALANCE.productionGrowth}, couts x${BALANCE.buildingCostScale}) ===`);
console.log("jour | M C F entr sol | metal/h  cristal/h carb/h | amortissement mine M");
for (const s of playSeason(BALANCE).snaps) {
  console.log(`${String(s.day).padStart(4)} | ${s.b.mineMetal} ${s.b.mineCristal} ${s.b.synthCarburant}  ${s.b.entrepot}    ${s.b.centraleSolaire} | ${f(s.metalH).padStart(8)} ${f(s.cristalH).padStart(9)} ${f(s.fuelH).padStart(7)} | ${s.payback.toFixed(1)} h`);
}

console.log("\n=== Trajets (heures) et carburant ===");
console.log("distance | sonde std | intercepteur std | croiseur lente / std / rapide | cuirasse std");
for (const d of [1, 5, 15, 48, 66]) {
  const h = (ship: keyof typeof SHIPS, v: "lente" | "standard" | "rapide" = "standard") => travelHours(d, [{ ship, count: 1 }], v).toFixed(2);
  console.log(`${String(d).padStart(8)} | ${h("sonde").padStart(9)} | ${h("intercepteur").padStart(16)} | ${`${h("croiseur", "lente")} / ${h("croiseur")} / ${h("croiseur", "rapide")}`.padEnd(29)} | ${h("cuirasse").padStart(12)}`);
}
const raid = [{ ship: "croiseur" as const, count: 10 }];
console.log(`\n10 croiseurs, 15 systemes : carburant lente ${f(fuelCost(raid, 15, "lente"))} / std ${f(fuelCost(raid, 15, "standard"))} / rapide ${f(fuelCost(raid, 15, "rapide"))}; capacite de pillage ${f(10 * SHIPS.croiseur.capacite)}`);
