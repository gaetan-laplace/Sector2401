/** E1 - Types de domaine V1. 1 tick = 1 seconde. */

import { BuildingKey } from "./catalog";

export const GALAXY_COUNT = 7;
export const SYSTEMS_PER_GALAXY = 49;
export const PLANETS_PER_SYSTEM = 7;

export type ResourceId = "metal" | "cristal" | "carburant" | "exotique";

/** Slot orbital 1..7 : brulant (1-2), tempere (3-5, le 4 optimal), glace (6-7). */
export interface PlanetSlot {
  index: number;
  sizeFactor: number;
  energyFactor: number;
  fuelFactor: number;
}

export interface System {
  galaxy: number;
  index: number;
  slots: PlanetSlot[];
}

export type Buildings = Record<BuildingKey, number>;

export interface Planet {
  id: string;
  systemKey: string;
  slot: number;
  ownerId: string | null;
  /** lune : naturelle (event stellaire) ou artificielle */
  moon: Moon | null;
  buildings: Buildings;
  /** defenses statiques (E6) */
  fortifications: { tourelles: number; casernes: number };
  stock: Record<ResourceId, number>;
  queue: { building: BuildingKey; toLevel: number; doneAtTick: number }[];
  createdAtTick: number;
}

export interface Moon {
  id: string;
  origine: "naturelle" | "artificielle";
  buildings: Record<string, number>;
  /** port de phalange : visualise les flottes proches (F3) */
  phalangeLevel: number;
}

export interface Player {
  id: string;
  pseudo: string;
  allianceTag: string | null;
  createdAtTick: number;
  points: Points;
  technologieChoisies: string[];
  jetonsSaison: string[];
}

export interface Points {
  global: number;
  militaire: number;
  recherche: number;
  economie: number;
  batailles: number;
}

export interface DebrisField {
  systemKey: string;
  slot: number;
  metal: number;
  cristal: number;
  createdAtTick: number;
  /** visible de tous, ramassable par tous (spec D7) */
}
