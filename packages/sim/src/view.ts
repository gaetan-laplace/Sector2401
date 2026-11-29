/** E2 - Vue d'une planete pour le client. Le client affiche ces valeurs et ne calcule rien (regle d'or). */

import { BALANCE, Balance } from "./balance";
import { BUILDINGS, BuildingKey } from "./catalog";
import { BuildCheck, checkBuild, energyDemand, energyRatio, energySupply, productionPerHour, storageCap, Stock } from "./tick";
import type { Planet } from "./types";

export interface BuildOption {
  building: BuildingKey;
  nom: string;
  toLevel: number;
  cost: { metal: number; cristal: number };
  ticks: number;
  /** null = commandable ; sinon la raison du refus */
  blocked: "queue_full" | "insufficient_resources" | null;
  /** ticks avant de pouvoir payer ce niveau a la production actuelle (0 = deja abordable).
   *  null = jamais en l'etat : cout superieur au plafond de stockage, ou pas de production. */
  affordableInTicks: number | null;
}

export interface PlanetView {
  id: string;
  systemKey: string;
  slot: number;
  tick: number;
  buildings: Planet["buildings"];
  stock: Stock;
  cap: number;
  /** ticks restants avant que le stock de chaque ressource atteigne le plafond (null = ne monte pas) */
  fullInTicks: Record<keyof Stock, number | null>;
  productionPerHour: Stock;
  energy: { supply: number; demand: number; ratio: number };
  queue: { building: BuildingKey; nom: string; toLevel: number; remainingTicks: number }[];
  queueLimit: number;
  options: BuildOption[];
}

const nomOf = (k: BuildingKey) => BUILDINGS.find((b) => b.key === k)!.nom;

function affordableIn(cost: { metal: number; cristal: number }, planet: Planet, ph: Stock, cap: number): number | null {
  let worst = 0;
  for (const r of ["metal", "cristal"] as const) {
    const missing = cost[r] - planet.stock[r];
    if (missing <= 0) continue;
    if (cost[r] > cap || ph[r] <= 0) return null;
    worst = Math.max(worst, Math.ceil((missing / ph[r]) * 3600));
  }
  return worst;
}

export function planetView(planet: Planet, tick: number, cfg: Balance = BALANCE): PlanetView {
  const ph = productionPerHour(planet, cfg);
  const cap = storageCap(planet.buildings.entrepot, cfg);
  const fullInTicks = {} as PlanetView["fullInTicks"];
  for (const k of Object.keys(ph) as (keyof Stock)[]) {
    fullInTicks[k] = ph[k] > 0 && planet.stock[k] < cap ? Math.ceil(((cap - planet.stock[k]) / ph[k]) * 3600) : null;
  }
  const options: BuildOption[] = BUILDINGS.map((b) => {
    const c: BuildCheck = checkBuild(planet, b.key, tick, cfg);
    if (c.ok) return { building: b.key, nom: b.nom, toLevel: c.toLevel, cost: c.cost, ticks: c.ticks, blocked: null, affordableInTicks: 0 };
    // meme refuse, on affiche le prochain niveau et son cout pour que le joueur voie ce qui lui manque
    // la file reste en place : le prochain niveau commandable tient compte des chantiers deja en file
    const probe = checkBuild({ ...planet, stock: { metal: 1e15, cristal: 1e15, carburant: 0, exotique: 0 } }, b.key, tick, { ...cfg, queueLimit: Infinity });
    if (!probe.ok) return { building: b.key, nom: b.nom, toLevel: 0, cost: { metal: 0, cristal: 0 }, ticks: 0, blocked: c.reason, affordableInTicks: null };
    return { building: b.key, nom: b.nom, toLevel: probe.toLevel, cost: probe.cost, ticks: probe.ticks, blocked: c.reason, affordableInTicks: affordableIn(probe.cost, planet, ph, cap) };
  });
  return {
    id: planet.id, systemKey: planet.systemKey, slot: planet.slot, tick,
    buildings: { ...planet.buildings },
    stock: { ...planet.stock },
    cap, fullInTicks, productionPerHour: ph,
    energy: { supply: energySupply(planet, cfg), demand: energyDemand(planet, cfg), ratio: energyRatio(planet, cfg) },
    queue: planet.queue.map((q) => ({ building: q.building, nom: nomOf(q.building), toLevel: q.toLevel, remainingTicks: Math.max(0, q.doneAtTick - tick) })),
    queueLimit: cfg.queueLimit,
    options,
  };
}

/** Ce qui s'est passe pendant l'absence du joueur : montre a la reconnexion (jamais punitif, toujours honnete). */
export interface ReturnSummary {
  awayTicks: number;
  completed: { planetId: string; building: BuildingKey; nom: string; toLevel: number; atTick: number }[];
  /** ressources produites pendant l'absence (somme des planetes) */
  produced: Stock;
  /** production perdue faute de place dans les entrepots */
  lost: Stock;
}

export function buildingName(k: BuildingKey): string {
  return nomOf(k);
}
