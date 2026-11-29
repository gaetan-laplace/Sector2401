import { describe, expect, it } from "vitest";
import { initialState, reducer } from "../src/state";
import { orderBuild, planetView, starterView, createStarterPlanet } from "./fixtures";

const server = (msg: any) => ({ type: "server" as const, msg });

describe("etat client", () => {
  it("recoit la planete et garde l'ordre d'arrivee", () => {
    const s = reducer(initialState, server({ kind: "planet", view: starterView() }));
    expect(s.planetOrder).toEqual(["planete-test"]);
    const s2 = reducer(s, server({ kind: "planet", view: starterView(undefined, 10) }));
    expect(s2.planetOrder).toEqual(["planete-test"]); // pas de doublon
    expect(s2.planets["planete-test"].tick).toBe(10);
  });
  it("build accepte : notification avec le batiment et le niveau", () => {
    const p = createStarterPlanet("planete-test", "1-1", 4, "j", 0);
    orderBuild(p, "mineMetal", 0);
    const s = reducer(initialState, server({ kind: "build_result", ok: true, view: planetView(p, 0) }));
    expect(s.notice).toMatchObject({ tone: "ok" });
    expect(s.notice!.text).toContain("Mine de métal");
    expect(s.notice!.text).toContain("niveau 2");
    expect(s.planets["planete-test"].queue).toHaveLength(1);
  });
  it("build refuse : notification d'avertissement, vue mise a jour si fournie", () => {
    const s = reducer(initialState, server({ kind: "build_result", ok: false, reason: "insufficient_resources", view: starterView() }));
    expect(s.notice).toMatchObject({ tone: "warn", text: "Ressources insuffisantes." });
    expect(Object.keys(s.planets)).toHaveLength(1);
  });
  it("resume de retour : stocke puis ferme", () => {
    const summary = { awayTicks: 3_600, completed: [], produced: { metal: 1, cristal: 1, carburant: 1, exotique: 0 }, lost: { metal: 0, cristal: 0, carburant: 0, exotique: 0 } };
    let s = reducer(initialState, server({ kind: "return_summary", summary }));
    expect(s.summary).toEqual(summary);
    s = reducer(s, { type: "dismiss_summary" });
    expect(s.summary).toBeNull();
  });
  it("tick et connexion", () => {
    let s = reducer(initialState, { type: "connection", connection: "open" });
    s = reducer(s, server({ kind: "tick", tick: 42 }));
    expect(s).toMatchObject({ connection: "open", tick: 42 });
  });
  it("les notifications ont un id croissant (pour reinitialiser le minuteur)", () => {
    let s = reducer(initialState, server({ kind: "error", reason: "bad_message" }));
    const first = s.notice!.id;
    s = reducer(s, server({ kind: "error", reason: "bad_message" }));
    expect(s.notice!.id).toBeGreaterThan(first);
  });
});
