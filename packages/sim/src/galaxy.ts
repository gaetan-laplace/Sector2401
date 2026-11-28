import { Rng } from "./rng";
import { GALAXY_COUNT, SYSTEMS_PER_GALAXY, PlanetSlot, System } from "./types";

/** Genere le monde : 7 galaxies x 49 systemes x 7 slots planetaires. Deterministe par seed de saison. */
export function generateGalaxies(seed: number): System[] {
  const rng = new Rng(seed);
  const systems: System[] = [];
  for (let g = 0; g < GALAXY_COUNT; g++) {
    for (let s = 0; s < SYSTEMS_PER_GALAXY; s++) {
      const slots: PlanetSlot[] = [];
      for (let p = 1; p <= 7; p++) {
        // extrimites (1-2, 6-7) plus petites, slot 4 le plus grand (spec 3.2)
        const sizeFactor = p === 4 ? 1.25 : p === 3 || p === 5 ? 1.15 : 0.8;
        const energyFactor = p <= 2 ? 1.5 : p <= 5 ? 1.0 : 0.6; // chaud -> energie
        const fuelFactor = p >= 6 ? 1.5 : p >= 3 && p <= 5 ? 1.0 : 0.5; // froid -> carburant
        slots.push({ index: p, sizeFactor, energyFactor, fuelFactor });
      }
      systems.push({ galaxy: g, index: s, slots });
      rng.next(); // consomme le brut pour stabiliser la sequence
    }
  }
  return systems;
}

export function systemKey(galaxy: number, index: number): string {
  return `${galaxy}-${index}`;
}
