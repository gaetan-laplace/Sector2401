import type { Planet } from "../src/types";

type PlanetOverrides = Omit<Partial<Planet>, "buildings"> & { buildings?: Partial<Planet["buildings"]> };

export function makePlanet(over: PlanetOverrides = {}): Planet {
  const { buildings, ...rest } = over;
  return {
    id: "p-test", systemKey: "1-1", slot: 4, ownerId: "joueur", moon: null,
    buildings: { mineMetal: 0, mineCristal: 0, synthCarburant: 0, entrepot: 1, centraleSolaire: 0, caserne: 0, atelier: 0, laboratoire: 0, siloBlinde: 0, sondeur: 0, phalange: 0, yardLunaire: 0, ...buildings },
    fortifications: { tourelles: 0, casernes: 0 },
    stock: { metal: 0, cristal: 0, carburant: 0, exotique: 0 },
    queue: [], createdAtTick: 0,
    ...rest,
  };
}
