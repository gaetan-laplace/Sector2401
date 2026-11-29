import { describe, expect, it } from "vitest";
import { handleMessage, MAX_MESSAGE_BYTES } from "../src/protocol";
import { initStore, stepStore, TEST_PLANET_ID } from "../src/store";

const send = (state: ReturnType<typeof initStore>, msg: unknown) => handleMessage(state, typeof msg === "string" ? msg : JSON.stringify(msg));

describe("protocole serveur-first", () => {
  it("get_planet renvoie la vue de la planete du joueur", () => {
    const r = send(initStore(), { kind: "get_planet", planetId: TEST_PLANET_ID });
    expect(r.kind).toBe("planet");
  });
  it("build valide debite et met en file, la vue renvoyee le montre", () => {
    const s = initStore();
    const before = s.planets[0].stock.metal;
    const r = send(s, { kind: "build", planetId: TEST_PLANET_ID, building: "mineMetal" });
    expect(r).toMatchObject({ kind: "build_result", ok: true });
    expect(s.planets[0].stock.metal).toBeLessThan(before);
    expect(s.planets[0].queue).toHaveLength(1);
    expect(s.events.at(-1)).toMatchObject({ kind: "build" });
  });
  it("le chantier se termine au bout du bon nombre de ticks serveur", () => {
    const s = initStore();
    send(s, { kind: "build", planetId: TEST_PLANET_ID, building: "mineMetal" });
    const done = s.planets[0].queue[0].doneAtTick;
    while (s.tick < done) stepStore(s);
    expect(s.planets[0].buildings.mineMetal).toBe(2);
  });
  it("refuse sans ressources, avec la raison", () => {
    const s = initStore();
    s.planets[0].stock.metal = 0;
    expect(send(s, { kind: "build", planetId: TEST_PLANET_ID, building: "mineMetal" })).toMatchObject({ ok: false, reason: "insufficient_resources" });
  });
  it("refuse une planete inconnue ou qui n'appartient pas au joueur", () => {
    const s = initStore();
    expect(send(s, { kind: "build", planetId: "autre", building: "mineMetal" })).toMatchObject({ ok: false, reason: "unknown_planet" });
    expect(handleMessage(s, JSON.stringify({ kind: "build", planetId: TEST_PLANET_ID, building: "mineMetal" }), "intrus")).toMatchObject({ ok: false, reason: "unknown_planet" });
  });
  it("rejette JSON invalide, type inconnu, batiment inconnu et messages trop gros", () => {
    const s = initStore();
    expect(send(s, "{pas du json")).toEqual({ kind: "error", reason: "bad_message" });
    expect(send(s, { kind: "teleport" })).toEqual({ kind: "error", reason: "unknown_kind" });
    expect(send(s, { kind: "build", planetId: TEST_PLANET_ID, building: "__proto__" })).toEqual({ kind: "error", reason: "bad_message" });
    expect(send(s, { kind: "build", planetId: TEST_PLANET_ID })).toEqual({ kind: "error", reason: "bad_message" });
    expect(send(s, "x".repeat(MAX_MESSAGE_BYTES + 1))).toEqual({ kind: "error", reason: "bad_message" });
  });
  it("le journal d'evenements reste borne", () => {
    const s = initStore();
    for (let i = 0; i < 1_200; i++) send(s, { kind: "build", planetId: TEST_PLANET_ID, building: "mineMetal" });
    expect(s.events.length).toBeLessThanOrEqual(1_000);
  });
});
