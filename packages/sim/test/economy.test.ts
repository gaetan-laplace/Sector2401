import { describe, expect, it } from "vitest";
import { BALANCE, BUILDINGS, buildingCost, catchUp, checkBuild, createStarterPlanet, energyRatio, orderBuild, planetView, productionPerHour, runTick, storageCap, produceFor, Planet } from "../src";
import { makePlanet } from "./helpers";

const def = (k: string) => BUILDINGS.find((b) => b.key === k)!;
/** Valeurs brutes de la spec (annexe 10.2), sans l'echelle de calibrage. */
const SPEC = { ...BALANCE, buildingCostScale: 1 };

describe("couts et durees", () => {
  it("niveau 0 -> 1 coute le cout de base de la spec (annexe 10.2)", () => {
    expect(buildingCost(def("mineMetal"), 0, SPEC)).toEqual({ metal: 320, cristal: 120 });
    expect(buildingCost(def("laboratoire"), 0, SPEC)).toEqual({ metal: 800, cristal: 900 });
  });
  it("croissance de 1,45 par niveau", () => {
    expect(buildingCost(def("mineMetal"), 1, SPEC)).toEqual({ metal: Math.round(320 * 1.45), cristal: Math.round(120 * 1.45) });
    expect(buildingCost(def("mineMetal"), 4, SPEC).metal).toBe(Math.round(320 * 1.45 ** 4));
  });
  it("l'echelle de calibrage multiplie les couts de batiments", () => {
    const x = { ...BALANCE, buildingCostScale: 10 };
    expect(buildingCost(def("mineMetal"), 0, x)).toEqual({ metal: 3200, cristal: 1200 });
    expect(buildingCost(def("mineMetal"), 0).metal).toBe(320 * BALANCE.buildingCostScale);
  });
});

const RICH = { metal: 1e9, cristal: 1e9, carburant: 0, exotique: 0 };

describe("ordre de construction", () => {
  it("debite le cout et met le chantier en file", () => {
    const p = makePlanet({ stock: { metal: 1000, cristal: 1000, carburant: 0, exotique: 0 } });
    const r = orderBuild(p, "mineMetal", 100, SPEC);
    expect(r.ok).toBe(true);
    expect(p.stock.metal).toBe(1000 - 320);
    expect(p.stock.cristal).toBe(1000 - 120);
    expect(p.queue).toHaveLength(1);
    expect(p.queue[0].toLevel).toBe(1);
    // slot 4 : taille 1,25 -> 1 h / 1,25 = 2 880 ticks
    expect(p.queue[0].doneAtTick).toBe(100 + 2880);
  });
  it("les ordres s'enchainent : le suivant demarre quand le precedent finit", () => {
    const p = makePlanet({ stock: { ...RICH } });
    orderBuild(p, "mineMetal", 0, SPEC);
    const r2 = orderBuild(p, "mineCristal", 50, SPEC);
    expect(r2.ok && r2.startTick).toBe(p.queue[0].doneAtTick);
    expect(p.queue[1].doneAtTick).toBe(p.queue[0].doneAtTick + Math.round((1.2 / 1.25) * 3600));
  });
  it("deux ordres sur le meme batiment montent d'un niveau chacun, au bon cout", () => {
    const p = makePlanet({ stock: { ...RICH } });
    orderBuild(p, "mineMetal", 0, SPEC);
    const before = p.stock.metal;
    const r = orderBuild(p, "mineMetal", 0, SPEC);
    expect(r.ok && r.toLevel).toBe(2);
    expect(before - p.stock.metal).toBe(Math.round(320 * 1.45));
    expect(p.queue.map((q) => q.toLevel)).toEqual([1, 2]);
  });
  it("refuse au-dela de la limite de file (3), sans rien debiter", () => {
    const p = makePlanet({ stock: { ...RICH } });
    for (let i = 0; i < BALANCE.queueLimit; i++) expect(orderBuild(p, "mineMetal", 0, SPEC).ok).toBe(true);
    const before = { ...p.stock };
    expect(orderBuild(p, "mineCristal", 0, SPEC)).toEqual({ ok: false, reason: "queue_full" });
    expect(p.stock).toEqual(before);
    expect(p.queue).toHaveLength(BALANCE.queueLimit);
  });
  it("refuse sans ressources suffisantes, sans rien debiter", () => {
    const p = makePlanet({ stock: { metal: 100, cristal: 1000, carburant: 0, exotique: 0 } });
    expect(orderBuild(p, "mineMetal", 0, SPEC)).toEqual({ ok: false, reason: "insufficient_resources" });
    expect(p.stock.metal).toBe(100);
    expect(p.queue).toHaveLength(0);
  });
  it("les chantiers se terminent dans l'ordre, chacun a son echeance", () => {
    const p = makePlanet({ buildings: { centraleSolaire: 2 }, stock: { ...RICH } });
    orderBuild(p, "mineMetal", 0, SPEC);
    orderBuild(p, "mineMetal", 0, SPEC);
    const [d1, d2] = p.queue.map((q) => q.doneAtTick);
    for (let t = 1; t < d1; t++) runTick({ tick: t, planets: [p] });
    expect(p.buildings.mineMetal).toBe(0);
    runTick({ tick: d1, planets: [p] });
    expect(p.buildings.mineMetal).toBe(1);
    expect(p.queue).toHaveLength(1);
    for (let t = d1 + 1; t < d2; t++) runTick({ tick: t, planets: [p] });
    expect(p.buildings.mineMetal).toBe(1);
    runTick({ tick: d2, planets: [p] });
    expect(p.buildings.mineMetal).toBe(2);
    expect(p.queue).toHaveLength(0);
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
    orderBuild(p, "mineMetal", 0, SPEC); // se termine au milieu de la periode
    orderBuild(p, "mineCristal", 0, SPEC); // puis enchaine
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

describe("planete de depart et vue client", () => {
  it("la planete de depart produit des le premier tick", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    expect(energyRatio(p)).toBe(1);
    expect(productionPerHour(p).metal).toBeGreaterThan(0);
  });
  it("le joueur peut agir des la premiere minute (stock de depart >= une montee de mine)", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    expect(orderBuild(p, "mineMetal", 0).ok).toBe(true);
  });
  it("la vue expose cout, duree et raison de blocage de chaque batiment", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    const v = planetView(p, 0);
    const mine = v.options.find((o) => o.building === "mineMetal")!;
    expect(mine.toLevel).toBe(2);
    expect(mine.cost.metal).toBe(Math.round(320 * 1.45 * BALANCE.buildingCostScale));
    expect(mine.blocked).toBeNull();
    const solar = v.options.find((o) => o.building === "centraleSolaire")!;
    expect(solar.blocked).toBe("insufficient_resources"); // cristal insuffisant
    expect(solar.cost.cristal).toBeGreaterThan(p.stock.cristal);
    expect(v.queueLimit).toBe(BALANCE.queueLimit);
  });
  it("la vue donne le temps restant des chantiers et le temps avant plafond", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    orderBuild(p, "mineMetal", 10);
    const v = planetView(p, 100);
    expect(v.queue[0].remainingTicks).toBe(p.queue[0].doneAtTick - 100);
    expect(v.fullInTicks.metal).toBeGreaterThan(0);
  });
});

describe("rapport de tick", () => {
  it("ne signale aucune perte tant que l'entrepot n'est pas plein (pas de residu flottant)", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    const r = runTick({ tick: 1, planets: [p] });
    expect(r.lost).toEqual({});
    expect(produceFor(p, 3600)).toEqual({ metal: 0, cristal: 0, carburant: 0, exotique: 0 });
  });
  it("signale les chantiers termines et les pertes au plafond", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    p.stock.metal = 249_999;
    p.queue.push({ building: "entrepot", toLevel: 2, doneAtTick: 5 });
    let completed = 0, lostMetal = 0;
    for (let t = 1; t <= 10; t++) {
      const r = runTick({ tick: t, planets: [p] });
      completed += r.completed.length;
      lostMetal += r.lost["p1"]?.metal ?? 0;
    }
    expect(completed).toBe(1);
    expect(lostMetal).toBeGreaterThan(0); // plein avant la fin du chantier
  });
});

describe("abordable dans", () => {
  it("0 si deja abordable, sinon le temps de production necessaire", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    const v = planetView(p, 0);
    expect(v.options.find((o) => o.building === "mineMetal")!.affordableInTicks).toBe(0);
    const solar = v.options.find((o) => o.building === "centraleSolaire")!;
    expect(solar.blocked).toBe("insufficient_resources");
    const missing = solar.cost.cristal - p.stock.cristal;
    expect(solar.affordableInTicks).toBe(Math.ceil((missing / productionPerHour(p).cristal) * 3600));
  });
  it("null si le cout depasse le plafond de stockage : il faut d'abord un entrepot", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    p.buildings.entrepot = 0; // plafond 50 000
    p.buildings.mineMetal = 25; // cout bien au-dessus de 50 000
    const o = planetView(p, 0).options.find((x) => x.building === "mineMetal")!;
    expect(o.cost.metal).toBeGreaterThan(50_000);
    expect(o.affordableInTicks).toBeNull();
  });
});

describe("vue : prochain niveau commandable", () => {
  it("tient compte des chantiers deja en file, meme quand l'option est bloquee", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    orderBuild(p, "mineMetal", 0); // niveau 2 en file (stock 6 000 -> ~1 360 metal restant)
    const o = planetView(p, 0).options.find((x) => x.building === "mineMetal")!;
    expect(o.toLevel).toBe(3);
    expect(o.cost.metal).toBe(Math.round(320 * 1.45 ** 2 * BALANCE.buildingCostScale));
    expect(o.blocked).toBe("insufficient_resources");
    expect(o.affordableInTicks).toBeGreaterThan(0); // plus jamais "abordable dans 0 s" alors qu'il est bloque
  });
  it("file pleine : l'option garde le bon niveau et le bon cout", () => {
    const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
    p.stock.metal = 1e6; p.stock.cristal = 1e6;
    for (let i = 0; i < BALANCE.queueLimit; i++) orderBuild(p, "mineMetal", 0);
    const o = planetView(p, 0).options.find((x) => x.building === "mineMetal")!;
    expect(o.blocked).toBe("queue_full");
    expect(o.toLevel).toBe(1 + BALANCE.queueLimit + 1);
  });
  it("invariant : une option bloquee faute de ressources n'est jamais 'abordable dans 0'", () => {
    for (const metal of [0, 500, 3_000, 5_000]) {
      const p = createStarterPlanet("p1", "1-1", 4, "j", 0);
      p.stock.metal = metal;
      orderBuild(p, "entrepot", 0);
      for (const o of planetView(p, 0).options) {
        if (o.blocked === "insufficient_resources") expect(o.affordableInTicks).not.toBe(0);
      }
    }
  });
});
