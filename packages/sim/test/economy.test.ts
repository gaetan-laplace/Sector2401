import { describe, expect, it } from "vitest";
import { BALANCE, BUILDINGS, buildingCost, catchUp, checkBuild, energyRatio, orderBuild, productionPerHour, runTick, storageCap, produceFor, Planet } from "../src";
import { makePlanet } from "./helpers";

const def = (k: string) => BUILDINGS.find((b) => b.key === k)!;

describe("couts et durees", () => {
  it("niveau 0 -> 1 coute le cout de base de la spec (annexe 10.2)", () => {
    expect(buildingCost(def("mineMetal"), 0)).toEqual({ metal: 320, cristal: 120 });
    expect(buildingCost(def("laboratoire"), 0)).toEqual({ metal: 800, cristal: 900 });
  });
  it("croissance de 1,45 par niveau", () => {
    expect(buildingCost(def("mineMetal"), 1)).toEqual({ metal: Math.round(320 * 1.45), cristal: Math.round(120 * 1.45) });
    expect(buildingCost(def("mineMetal"), 4).metal).toBe(Math.round(320 * 1.45 ** 4));
  });
});

describe("ordre de construction", () => {
  it("debite le cout et met le chantier en file", () => {
    const p = makePlanet({ stock: { metal: 1000, cristal: 1000, carburant: 0, exotique: 0 } });
    const r = orderBuild(p, "mineMetal", 100);
    expect(r.ok).toBe(true);
    expect(p.stock.metal).toBe(1000 - 320);
    expect(p.stock.cristal).toBe(1000 - 120);
    expect(p.queue).toHaveLength(1);
    expect(p.queue[0].toLevel).toBe(1);
    // slot 4 : taille 1,25 -> 1 h / 1,25 = 2 880 ticks
    expect(p.queue[0].doneAtTick).toBe(100 + 2880);
  });
  it("refuse un second chantier tant que le premier tourne, sans rien debiter", () => {
    const p = makePlanet({ stock: { metal: 5000, cristal: 5000, carburant: 0, exotique: 0 } });
    orderBuild(p, "mineMetal", 0);
    const before = { ...p.stock };
    const r = checkBuild(p, "mineCristal");
    expect(r).toEqual({ ok: false, reason: "queue_busy" });
    expect(orderBuild(p, "mineCristal", 0)).toEqual({ ok: false, reason: "queue_busy" });
    expect(p.stock).toEqual(before);
  });
  it("refuse sans ressources suffisantes, sans rien debiter", () => {
    const p = makePlanet({ stock: { metal: 100, cristal: 1000, carburant: 0, exotique: 0 } });
    expect(orderBuild(p, "mineMetal", 0)).toEqual({ ok: false, reason: "insufficient_resources" });
    expect(p.stock.metal).toBe(100);
    expect(p.queue).toHaveLength(0);
  });
  it("le chantier se termine a l'echeance et la production suit", () => {
    const p = makePlanet({ buildings: { centraleSolaire: 2 }, stock: { metal: 1000, cristal: 1000, carburant: 0, exotique: 0 } });
    orderBuild(p, "mineMetal", 0);
    const done = p.queue[0].doneAtTick;
    for (let t = 1; t < done; t++) runTick({ tick: t, planets: [p] });
    expect(p.buildings.mineMetal).toBe(0);
    runTick({ tick: done, planets: [p] });
    expect(p.buildings.mineMetal).toBe(1);
    expect(p.queue).toHaveLength(0);
    expect(productionPerHour(p).metal).toBeGreaterThan(0);
  });
});

describe("stockage", () => {
  it("plancher a 50 000 sans entrepot, 250 000 par niveau ensuite (spec 10.3)", () => {
    expect(storageCap(0)).toBe(BALANCE.storage.floor);
    expect(storageCap(1)).toBe(250_000);
    expect(storageCap(3)).toBe(750_000);
  });
  it("la production s'arrete au plafond et la perte est rapportee", () => {
    const p = makePlanet({ buildings: { mineMetal: 5, centraleSolaire: 5 }, stock: { metal: 249_000, cristal: 0, carburant: 0, exotique: 0 } });
    const gain = productionPerHour(p).metal; // sur 1 h
    const lost = produceFor(p, 3600);
    expect(p.stock.metal).toBe(250_000);
    expect(lost.metal).toBeCloseTo(gain - 1000, 6);
  });
  it("un stock au-dessus du plafond n'est jamais reduit (jamais destructeur)", () => {
    const p = makePlanet({ buildings: { mineMetal: 3, centraleSolaire: 3 }, stock: { metal: 400_000, cristal: 0, carburant: 0, exotique: 0 } });
    produceFor(p, 10_000);
    expect(p.stock.metal).toBe(400_000);
  });
});

describe("energie", () => {
  it("sans centrale, les mines ne produisent rien", () => {
    const p = makePlanet({ buildings: { mineMetal: 3 } });
    expect(energyRatio(p)).toBe(0);
    expect(productionPerHour(p).metal).toBe(0);
  });
  it("une energie insuffisante reduit la production proportionnellement", () => {
    const p = makePlanet({ buildings: { mineMetal: 6, mineCristal: 6, synthCarburant: 6, centraleSolaire: 3 } });
    const r = energyRatio(p);
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThan(1);
    const full = makePlanet({ buildings: { mineMetal: 6, mineCristal: 6, synthCarburant: 6, centraleSolaire: 30 } });
    expect(productionPerHour(p).metal).toBeCloseTo(productionPerHour(full).metal * r, 6);
  });
});

describe("rattrapage hors ligne", () => {
  const start = (): Planet => {
    const p = makePlanet({ buildings: { mineMetal: 3, mineCristal: 2, synthCarburant: 1, centraleSolaire: 3 }, stock: { metal: 2000, cristal: 2000, carburant: 0, exotique: 0 } });
    orderBuild(p, "mineMetal", 0); // se termine au milieu de la periode
    return p;
  };
  it("equivaut a simuler tick par tick (y compris une fin de chantier en cours de route)", () => {
    const a = start(), b = start();
    const N = 9_000;
    for (let t = 1; t <= N; t++) runTick({ tick: t, planets: [a] });
    catchUp(b, 0, N);
    expect(b.buildings).toEqual(a.buildings);
    expect(b.queue).toEqual(a.queue);
    for (const k of ["metal", "cristal", "carburant", "exotique"] as const) {
      expect(b.stock[k]).toBeCloseTo(a.stock[k], 4);
    }
  });
  it("10 jours d'absence : calcul instantane, plafonne, rien de detruit", () => {
    const p = makePlanet({ buildings: { mineMetal: 6, centraleSolaire: 6, entrepot: 2 } });
    const t0 = Date.now();
    const lost = catchUp(p, 0, 864_000);
    expect(Date.now() - t0).toBeLessThan(50);
    expect(p.stock.metal).toBe(500_000); // plafond de l'entrepot niveau 2
    expect(lost.metal).toBeGreaterThan(0);
    expect(p.buildings.mineMetal).toBe(6);
  });
  it("un chantier deja echu est applique des le premier tick rattrape", () => {
    const p = makePlanet({ buildings: { centraleSolaire: 2 } });
    p.queue.push({ building: "mineMetal", toLevel: 1, doneAtTick: 5 });
    catchUp(p, 100, 200);
    expect(p.buildings.mineMetal).toBe(1);
  });
});
