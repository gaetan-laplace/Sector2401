/** E2 - Planete de depart. Hypothese de travail (pas dans la spec) : a figer avec le tutoriel E11. */

import type { Planet, ResourceId } from "./types";

export const STARTER_BUILDINGS: Planet["buildings"] = {
  mineMetal: 1, mineCristal: 1, synthCarburant: 1, entrepot: 1, centraleSolaire: 2,
  caserne: 0, atelier: 0, laboratoire: 0, siloBlinde: 0, sondeur: 0, phalange: 0, yardLunaire: 0,
};

export const STARTER_STOCK: Record<ResourceId, number> = { metal: 6_000, cristal: 3_500, carburant: 300, exotique: 0 };

export function createStarterPlanet(id: string, systemKey: string, slot: number, ownerId: string, tick: number): Planet {
  return {
    id, systemKey, slot, ownerId, moon: null,
    buildings: { ...STARTER_BUILDINGS },
    fortifications: { tourelles: 0, casernes: 0 },
    stock: { ...STARTER_STOCK },
    queue: [], createdAtTick: tick,
  };
}
