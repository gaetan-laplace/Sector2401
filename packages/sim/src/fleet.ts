/** E1 - Flottes et missions : types, distances, temps de trajet, carburant, protections. */

import { SHIPS, ShipKey } from "./catalog";

export type Vitesse = "lente" | "standard" | "rapide";

export const VITESSES: { key: Vitesse; mult: number; coutMult: number }[] = [
  { key: "lente", mult: 2.0, coutMult: 1.0 },
  { key: "standard", mult: 1.0, coutMult: 1.6 },
  { key: "rapide", mult: 0.5, coutMult: 3.0 },
];

/** Minutes de vol par unite de distance, vitesse standard. Plus la valeur est haute, plus le vaisseau est lent.
 *  Recalibre en E2 : 15 systemes = 30 min (sonde) a 2 h 30 (colonisateur) au lieu de 180 h. */
export const SHIP_MINUTES_PER_DISTANCE: Record<ShipKey, number> = {
  sonde: 2, intercepteur: 4, transport_leger: 6, croiseur: 6,
  transport_lourd: 8, recycleur: 8, cuirasse: 10, colonisateur: 12,
};

export type MissionKind = "raid" | "collecte" | "colonisation" | "espionnage" | "deployer" | "retour" | "exploration";

export interface ShipStack { ship: ShipKey; count: number }

export interface Mission {
  kind: MissionKind;
  departTick: number;
  arriveTick: number;
  cible: { galaxy: number; systeme: number; slot?: number };
  /** ordre de repli agressif par défaut ("degager a 50%"), spec figee */
  ordreRepli: "degager50" | "tenir";
  vitesse: Vitesse;
  /** chemin multi-etapes programmable : raid -> retour -> raid (spec figee) */
  legs?: Mission[];
}

export interface Fleet {
  id: string;
  ownerId: string;
  originPlanetId: string;
  cargo: { metal: number; cristal: number } | null;
  /** present `locationPlanetId` quand a quai, null quand en vol */
  locationPlanetId: string | null;
  mission: Mission | null;
  ships: ShipStack[];
  /** usure a quai :  1% d'efficacite/48h, restauree par entretien (spec 3.4) */
  usurePct: number;
  quaiSinceTick: number;
}

/** Distance V1 : intra-galaxie = delta systemes ; inter-galaxies = +3/systeme. */
export function distanceSystem(g1: number, s1: number, g2: number, s2: number): number {
  return Math.abs(s1 - s2) + Math.abs(g1 - g2) * 3;
}

/** Heures de trajet : le vaisseau le plus lent de la flotte impose son rythme. */
export function travelHours(dist: number, ships: ShipStack[], vitesse: Vitesse = "standard"): number {
  const v = VITESSES.find((x) => x.key === vitesse) || VITESSES[1];
  const slowest = Math.max(...ships.map((s) => SHIP_MINUTES_PER_DISTANCE[s.ship]));
  return (dist * slowest * v.mult) / 60;
}

/** Duree de trajet en ticks (1 tick = 1 seconde), au moins 1. */
export function travelTicks(dist: number, ships: ShipStack[], vitesse: Vitesse = "standard"): number {
  return Math.max(1, Math.round(travelHours(dist, ships, vitesse) * 3600));
}

/** Coût en carburant : conso par vaisseau x distance, multiplie par la vitesse. */
export function fuelCost(ships: ShipStack[], dist: number, vitesse: Vitesse = "standard"): number {
  const v = VITESSES.find((x) => x.key === vitesse) || VITESSES[1];
  let mass = 0;
  for (const s of ships) mass += SHIPS[s.ship].consoCarburant * s.count;
  return Math.round(mass * dist * v.coutMult);
}

/** Protection anti-ecart (M3) : cible intouchable si < 20 % des points de l'attaquant. */
export const PROTECTION_FACTOR = 0.2;
export function canAttack(attackerPoints: number, targetPoints: number): boolean {
  return targetPoints >= PROTECTION_FACTOR * attackerPoints;
}

/** Periode de grace : 1 semaine (M4). */
export const GRACE_TICKS = 7 * 86400;
export function underGrace(playerCreatedTick: number, tick: number): boolean {
  return tick - playerCreatedTick < GRACE_TICKS;
}

/** Regle de pillage : 2 raids max par attaquant sur une meme cible / 24h (D6). */
export const MAX_RAIDS_PER_24H = 2;
export function raidsRemaining(raids: number[], tick: number): number {
  const recent = raids.filter((t) => tick - t < 86400).length;
  return Math.max(0, MAX_RAIDS_PER_24H - recent);
}
