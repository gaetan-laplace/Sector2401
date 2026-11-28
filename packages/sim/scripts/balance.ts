/** E2 - Calibrage : joue une saison de 14 jours avec un joueur "30 min/jour" (4 connexions)
 *  sur une planete slot 4, en utilisant les vraies fonctions de la sim.
 *  Usage : npm run balance --workspace packages/sim   (optionnel : GROWTHS=1.1,1.2) */

import { BALANCE, Balance } from "../src/balance";
import { BuildingKey, SHIPS } from "../src/catalog";
import { fuelCost, travelHours } from "../src/fleet";
import { catchUp, checkBuild, energyRatio, orderBuild, productionPerHour, storageCap } from "../src/tick";
import { Planet } from "../src/types";

const DAY = 86_400;
const SEASON_DAYS = 14;
const CONNECT_HOURS = [7, 12, 18, 22]; // 4 connexions courtes ~ 30 min/jour

function starter(): Planet {
  return {
    id: "p", systemKey: "1-1", slot: 4, ownerId: "bot", moon: null,
    buildings: { mineMetal: 1, mineCristal: 1, synthCarburant: 1, entrepot: 1, centraleSolaire: 2, caserne: 0, atelier: 0, laboratoire: 0, siloBlinde: 0, sondeur: 0, phalange: 0, yardLunaire: 0 },
    fortifications: { tourelles: 0, casernes: 0 },
    stock: { metal: 1_500, cristal: 800, carburant: 300, exotique: 0 },
    queue: [], createdAtTick: 0,
  };
}

const WEIGHTS: Partial<Record<BuildingKey, number>> = { mineMetal: 3, mineCristal: 2, synthCarburant: 1 };

function decide(p: Planet, cfg: Balance): BuildingKey {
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

interface Snapshot { day: number; b: Planet["buildings"]; metalH: number; cristalH: number; fuelH: number; fillH: number; stock: Planet["stock"] }

function playSeason(cfg: Balance) {
  const p = starter();
  let t = 0;
  let lastDone = 0;
  let idle = 0;
  let fleetMetal = 0; // metal depense en flotte (surplus apres la reserve de construction)
  const snaps: Snapshot[] = [];
  const snap = (day: number) => {
    const ph = productionPerHour(p, cfg);
    snaps.push({ day, b: { ...p.buildings }, metalH: ph.metal, cristalH: ph.cristal, fuelH: ph.carburant, fillH: storageCap(p.buildings.entrepot, cfg) / Math.max(1, ph.metal), stock: { ...p.stock } });
  };
  for (let day = 0; day < SEASON_DAYS; day++) {
    for (const h of CONNECT_HOURS) {
      const target = day * DAY + h * 3600;
      catchUp(p, t, target, cfg);
      t = target;
      if (p.queue.length === 0) {
        const choice = decide(p, cfg);
        if (checkBuild(p, choice).ok) {
          idle += Math.max(0, t - lastDone);
          orderBuild(p, choice, t);
          lastDone = p.queue[0].doneAtTick;
        }
      }
      // reserve = prochain batiment prioritaire (x2) ; le reste part en flotte
      const next = decide(p, cfg);
      const nextCost = checkBuild({ ...p, queue: [], stock: { metal: 1e12, cristal: 1e12, carburant: 0, exotique: 0 } }, next);
      const reserve = nextCost.ok ? 2 * nextCost.cost.metal : 0;
      const spend = Math.max(0, p.stock.metal - reserve);
      fleetMetal += spend;
      p.stock.metal -= spend;
    }
    catchUp(p, t, (day + 1) * DAY, cfg);
    t = (day + 1) * DAY;
    snap(day + 1);
  }
  return { snaps, idleShare: idle / (SEASON_DAYS * DAY), fleetMetal };
}

const growths = (process.env.GROWTHS ?? "1.10,1.15,1.20,1.25").split(",").map(Number);
const f = (n: number) => Math.round(n).toLocaleString("fr-FR");

console.log("=== Economie : un joueur 30 min/jour, 1 planete (slot 4), 14 jours ===\n");
console.log("g     | niv mines M/C/F j3 | j7        | j14       | metal/h j7 | j14      | plein entrepot j14 | flotte saison (cuirasses) | file vide");
for (const g of growths) {
  const cfg: Balance = { ...BALANCE, productionGrowth: g };
  const { snaps, idleShare, fleetMetal } = playSeason(cfg);
  const lv = (s: Snapshot) => `${s.b.mineMetal}/${s.b.mineCristal}/${s.b.synthCarburant}`;
  const s3 = snaps[2], s7 = snaps[6], s14 = snaps[13];
  console.log(
    `${g.toFixed(2)}  | ${lv(s3).padEnd(18)} | ${lv(s7).padEnd(9)} | ${lv(s14).padEnd(9)} | ${f(s7.metalH).padStart(10)} | ${f(s14.metalH).padStart(8)} | ${s14.fillH.toFixed(1).padStart(14)} h    | ${(fleetMetal / SHIPS.cuirasse.cout.metal).toFixed(0).padStart(14)}            | ${(idleShare * 100).toFixed(0)} %`,
  );
}

const gSel = BALANCE.productionGrowth;
console.log(`\n=== Detail jour par jour, g = ${gSel} (valeur retenue) ===`);
console.log("jour | M C F entr sol  | metal/h  cristal/h carb/h | stock metal");
for (const s of playSeason(BALANCE).snaps) {
  console.log(
    `${String(s.day).padStart(4)} | ${s.b.mineMetal} ${s.b.mineCristal} ${s.b.synthCarburant}   ${s.b.entrepot}    ${s.b.centraleSolaire}  | ${f(s.metalH).padStart(8)} ${f(s.cristalH).padStart(9)} ${f(s.fuelH).padStart(7)} | ${f(s.stock.metal).padStart(10)}`,
  );
}

console.log("\n=== Trajets (heures) et carburant ===");
console.log("distance | sonde std | intercepteur std | croiseur lente / std / rapide | cuirasse std");
for (const d of [1, 5, 15, 48, 66]) {
  const h = (ship: keyof typeof SHIPS, v: "lente" | "standard" | "rapide" = "standard") => travelHours(d, [{ ship, count: 1 }], v).toFixed(2);
  console.log(`${String(d).padStart(8)} | ${h("sonde").padStart(9)} | ${h("intercepteur").padStart(16)} | ${`${h("croiseur", "lente")} / ${h("croiseur")} / ${h("croiseur", "rapide")}`.padEnd(29)} | ${h("cuirasse").padStart(12)}`);
}
const raid = [{ ship: "croiseur" as const, count: 10 }];
console.log(`\n10 croiseurs, 15 systemes : carburant lente ${f(fuelCost(raid, 15, "lente"))} / std ${f(fuelCost(raid, 15, "standard"))} / rapide ${f(fuelCost(raid, 15, "rapide"))}; capacite de pillage ${f(10 * SHIPS.croiseur.capacite)}`);
