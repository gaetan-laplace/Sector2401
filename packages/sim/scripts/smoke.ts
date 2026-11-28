/** Smoke test E1 : galaxie valide + 100 ticks de simulation sans erreur. */
import { generateGalaxies, systemKey } from "../src/galaxy";
import { type Planet } from "../src/types";
import { GALAXY_COUNT, SYSTEMS_PER_GALAXY } from "../src/types";
import { runTick } from "../src/tick";

const TOTAL = GALAXY_COUNT * SYSTEMS_PER_GALAXY;

const systems = generateGalaxies(42);
if (systems.length !== TOTAL) throw new Error(`343 systemes attendus, recu ${systems.length}`);

const planets: Planet[] = systems.slice(0, 20).flatMap((s) =>
  s.slots.map((slot) => ({
    id: `p-${s.galaxy}-${s.index}-${slot.index}`,
    systemKey: systemKey(s.galaxy, s.index),
    slot: slot.index,
    ownerId: "jou-test",
    moon: null,
    buildings: { mineMetal: 2, mineCristal: 2, synthCarburant: 1, entrepot: 1, centraleSolaire: 1, caserne: 0, atelier: 0, laboratoire: 0, siloBlinde: 0, sondeur: 0, phalange: 0, yardLunaire: 0 },
    fortifications: { tourelles: 0, casernes: 0 },
    stock: { metal: 0, cristal: 0, carburant: 0, exotique: 0 },
    queue: [],
    createdAtTick: 0,
  })),
);
for (let tick = 1; tick <= 100; tick++) runTick({ tick, planets });

console.log("smoke: ok");
