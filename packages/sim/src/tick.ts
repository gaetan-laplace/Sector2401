/** E2 - Moteur economique : pur, deterministe, aucun I/O.
 *  Regles : production 100 % hors ligne, plafonnee par l'entrepot (la production au-dela est perdue,
 *  jamais destructrice), un seul chantier a la fois par planete, couts debites a l'ordre. */

import { BALANCE, Balance } from "./balance";
import { BUILDINGS, BuildingKey, buildingCost, buildingHours } from "./catalog";
import { Planet, ResourceId } from "./types";

export const TICK_HOURS = 1 / 3600; // 1 tick = 1 seconde
const RESOURCES: ResourceId[] = ["metal", "cristal", "carburant", "exotique"];

export type Stock = Record<ResourceId, number>;

/** Plafond de stockage (spec D4). Niveau 0 : plancher, pour ne pas bloquer une planete neuve. */
export function storageCap(entrepotLevel: number, cfg: Balance = BALANCE): number {
  return entrepotLevel <= 0 ? cfg.storage.floor : cfg.storage.perLevel * entrepotLevel;
}

/** Facteur de taille par slot (extremites petites, position 4 optimale, spec 4.2). */
export function buildingSizeFactor(slot: number): number {
  return slot === 4 ? 1.25 : slot === 3 || slot === 5 ? 1.15 : 0.8;
}

export function slotEnergyFactor(slot: number): number {
  return slot <= 2 ? 1.5 : slot <= 5 ? 1.0 : 0.6;
}

export function slotFuelFactor(slot: number): number {
  return slot >= 6 ? 1.5 : slot >= 3 && slot <= 5 ? 1.0 : 0.5;
}

/** Energie demandee par un producteur (mine, synthetiseur) de niveau L. */
export function energyDemandOf(level: number, cfg: Balance = BALANCE): number {
  return level <= 0 ? 0 : cfg.energy.usePerLevel * level * Math.pow(cfg.energy.growth, level);
}

/** Energie fournie par la centrale solaire de la planete. */
export function energySupply(planet: Planet, cfg: Balance = BALANCE): number {
  const c = planet.buildings.centraleSolaire;
  return c <= 0 ? 0 : cfg.energy.supplyPerLevel * c * Math.pow(cfg.energy.growth, c) * slotEnergyFactor(planet.slot);
}

export function energyDemand(planet: Planet, cfg: Balance = BALANCE): number {
  const b = planet.buildings;
  return energyDemandOf(b.mineMetal, cfg) + energyDemandOf(b.mineCristal, cfg) + energyDemandOf(b.synthCarburant, cfg);
}

/** Ratio d'alimentation 0..1 applique a toute la production (1 = energie suffisante). */
export function energyRatio(planet: Planet, cfg: Balance = BALANCE): number {
  const need = energyDemand(planet, cfg);
  return need <= 0 ? 1 : Math.min(1, energySupply(planet, cfg) / need);
}

function levelOutput(base: number, level: number, g: number): number {
  return level <= 0 ? 0 : base * level * Math.pow(g, level - 1);
}

/** Production d'une planete par heure : niveau, energie et climat appliques. */
export function productionPerHour(planet: Planet, cfg: Balance = BALANCE): Stock {
  const b = planet.buildings;
  const g = cfg.productionGrowth;
  const ratio = energyRatio(planet, cfg);
  const size = buildingSizeFactor(planet.slot);
  return {
    metal: levelOutput(cfg.baseOutput.metal, b.mineMetal, g) * size * ratio,
    cristal: levelOutput(cfg.baseOutput.cristal, b.mineCristal, g) * size * ratio,
    carburant: levelOutput(cfg.baseOutput.carburant, b.synthCarburant, g) * slotFuelFactor(planet.slot) * ratio,
    exotique: cfg.baseOutput.exotique * (planet.slot >= 6 ? 1.0 : 0.4),
  };
}

/** Avance le stock de `ticks` ticks a production constante. Renvoie la production perdue au plafond.
 *  Un stock deja au-dessus du plafond n'est jamais reduit. */
export function produceFor(planet: Planet, ticks: number, cfg: Balance = BALANCE): Stock {
  const lost: Stock = { metal: 0, cristal: 0, carburant: 0, exotique: 0 };
  if (ticks <= 0) return lost;
  const cap = storageCap(planet.buildings.entrepot, cfg);
  const ph = productionPerHour(planet, cfg);
  for (const rid of RESOURCES) {
    const gain = ph[rid] * ticks * TICK_HOURS;
    const s = planet.stock[rid];
    if (s >= cap) {
      lost[rid] = gain; // deja plein : rien n'entre, rien n'est retire
    } else if (s + gain > cap) {
      planet.stock[rid] = cap;
      lost[rid] = s + gain - cap;
    } else {
      planet.stock[rid] = s + gain; // pas de perte : exactement 0, pas de residu flottant
    }
  }
  return lost;
}

/** Production + plafond pour un tick. Renvoie la production perdue au plafond. */
export function produce(planet: Planet, cfg: Balance = BALANCE): Stock {
  return produceFor(planet, 1, cfg);
}

export interface CompletedBuild { building: BuildingKey; toLevel: number }

/** Termine le chantier en tete de file si son echeance est atteinte ; le renvoie. */
export function processQueues(planet: Planet, tick: number): CompletedBuild | null {
  const q = planet.queue[0];
  if (!q || tick < q.doneAtTick) return null;
  (planet.buildings as Record<BuildingKey, number>)[q.building] = q.toLevel;
  planet.queue.shift();
  return { building: q.building, toLevel: q.toLevel };
}

/** Rattrape les ticks fromTick+1 .. toTick en un calcul par segments (production constante entre deux
 *  fins de chantier). Equivalent a appeler `runTick` tick par tick, sans boucler 864 000 fois pour
 *  une absence de 10 jours. Renvoie la production perdue au plafond sur la periode. */
export function catchUp(planet: Planet, fromTick: number, toTick: number, cfg: Balance = BALANCE): Stock {
  const lost: Stock = { metal: 0, cristal: 0, carburant: 0, exotique: 0 };
  let t = fromTick;
  while (t < toTick) {
    const head = planet.queue[0];
    // un chantier se termine au tick `done` (apres la production de ce tick, comme dans runTick)
    const done = head ? Math.max(head.doneAtTick, t + 1) : Infinity;
    const segEnd = Math.min(done, toTick);
    const l = produceFor(planet, segEnd - t, cfg);
    for (const rid of RESOURCES) lost[rid] += l[rid];
    t = segEnd;
    if (head && t === done) processQueues(planet, t);
  }
  return lost;
}

/** Duree de construction en ticks pour passer de `fromLevel` a `fromLevel + 1`. */
export function buildTicks(planet: Planet, building: BuildingKey, fromLevel: number): number {
  const def = BUILDINGS.find((b) => b.key === building)!;
  return Math.round(buildingHours(def, fromLevel, buildingSizeFactor(planet.slot)) * 3600);
}

export type BuildCheck =
  | { ok: true; toLevel: number; cost: { metal: number; cristal: number }; ticks: number; startTick: number }
  | { ok: false; reason: "queue_full" | "insufficient_resources" };

/** Niveau d'un batiment une fois tous les chantiers deja en file termines. */
export function projectedLevel(planet: Planet, building: BuildingKey): number {
  let level = (planet.buildings as Record<BuildingKey, number>)[building];
  for (const q of planet.queue) if (q.building === building) level = Math.max(level, q.toLevel);
  return level;
}

/** Validation serveur d'un ordre de construction, sans effet de bord (jamais cote client, N4).
 *  Un ordre s'enchaine apres le dernier chantier en file ; son cout est debite a l'ordre. */
export function checkBuild(planet: Planet, building: BuildingKey, tick = 0, cfg: Balance = BALANCE): BuildCheck {
  if (planet.queue.length >= cfg.queueLimit) return { ok: false, reason: "queue_full" };
  const fromLevel = projectedLevel(planet, building);
  const def = BUILDINGS.find((b) => b.key === building)!;
  const cost = buildingCost(def, fromLevel, cfg);
  if (planet.stock.metal < cost.metal || planet.stock.cristal < cost.cristal) {
    return { ok: false, reason: "insufficient_resources" };
  }
  const last = planet.queue[planet.queue.length - 1];
  const startTick = last ? Math.max(last.doneAtTick, tick) : tick;
  return { ok: true, toLevel: fromLevel + 1, cost, ticks: buildTicks(planet, building, fromLevel), startTick };
}

/** Ordre de construction : valide, debite le cout, met le chantier en file. */
export function orderBuild(planet: Planet, building: BuildingKey, tick: number, cfg: Balance = BALANCE): BuildCheck {
  const check = checkBuild(planet, building, tick, cfg);
  if (!check.ok) return check;
  planet.stock.metal -= check.cost.metal;
  planet.stock.cristal -= check.cost.cristal;
  planet.queue.push({ building, toLevel: check.toLevel, doneAtTick: check.startTick + check.ticks });
  return check;
}

export interface TickInput { tick: number; planets: Planet[] }

export interface TickReport {
  completed: { planetId: string; building: BuildingKey; toLevel: number }[];
  /** production perdue au plafond ce tick, par planete (uniquement si > 0) */
  lost: Record<string, Stock>;
}

/** Un tick de simulation : pur, deterministe. Renvoie ce qui s'est passe (pour le resume de retour). */
export function runTick(input: TickInput): TickReport {
  const report: TickReport = { completed: [], lost: {} };
  for (const p of input.planets) {
    if (p.ownerId === null) continue;
    const lost = produce(p);
    if (RESOURCES.some((r) => lost[r] > 0)) report.lost[p.id] = lost;
    const done = processQueues(p, input.tick);
    if (done) report.completed.push({ planetId: p.id, ...done });
  }
  return report;
}
