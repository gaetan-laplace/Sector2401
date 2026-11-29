import { describe, expect, it } from "vitest";
import { decisions } from "../src/decisions";
import { orderBuild, starterView } from "./fixtures";

const ids = (v: ReturnType<typeof starterView>) => decisions(v).map((d) => d.id);

describe("decisions en attente", () => {
  it("planete neuve : seule la file vide est signalee", () => {
    expect(ids(starterView())).toEqual(["queue-empty"]);
  });
  it("plus d'alerte de file des qu'un chantier tourne", () => {
    expect(ids(starterView((p) => { orderBuild(p, "mineMetal", 0); }))).not.toContain("queue-empty");
  });
  it("entrepot plein : alerte d'avertissement avec la ressource", () => {
    const v = starterView((p) => { p.stock.metal = 250_000; });
    const d = decisions(v).find((x) => x.id === "storage-full")!;
    expect(d.tone).toBe("warn");
    expect(d.text).toContain("métal");
  });
  it("entrepot bientot plein : information avec le delai", () => {
    const v = starterView((p) => { p.stock.metal = 249_000; });
    const d = decisions(v).find((x) => x.id === "storage-soon")!;
    expect(d.tone).toBe("info");
    expect(d.text).toMatch(/plein dans/);
  });
  it("energie insuffisante : alerte avec le pourcentage reel", () => {
    const v = starterView((p) => { p.buildings.mineMetal = 8; });
    const d = decisions(v).find((x) => x.id === "energy")!;
    expect(d.text).toContain(`${Math.round(v.energy.ratio * 100)} %`);
  });
});
