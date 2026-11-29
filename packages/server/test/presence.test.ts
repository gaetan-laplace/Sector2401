import { describe, expect, it } from "vitest";
import { handleMessage } from "../src/protocol";
import { AWAY_SUMMARY_MIN_TICKS, connectPlayer, disconnectPlayer, initStore, stepStore, TEST_PLANET_ID, TEST_PLAYER_ID } from "../src/store";

const advance = (s: ReturnType<typeof initStore>, ticks: number) => { for (let i = 0; i < ticks; i++) stepStore(s); };

describe("resume de retour", () => {
  it("rien si l'absence est courte (rechargement de page)", () => {
    const s = initStore();
    advance(s, 10);
    expect(connectPlayer(s, TEST_PLAYER_ID)).toBeNull();
    disconnectPlayer(s, TEST_PLAYER_ID);
    advance(s, AWAY_SUMMARY_MIN_TICKS - 1);
    expect(connectPlayer(s, TEST_PLAYER_ID)).toBeNull();
  });

  it("liste la production et les chantiers termines pendant l'absence", () => {
    const s = initStore();
    connectPlayer(s, TEST_PLAYER_ID);
    handleMessage(s, JSON.stringify({ kind: "build", planetId: TEST_PLANET_ID, building: "mineMetal" }));
    const done = s.planets[0].queue[0].doneAtTick;
    disconnectPlayer(s, TEST_PLAYER_ID);
    const leftAt = s.tick;
    while (s.tick < done + 100) stepStore(s);
    const sum = connectPlayer(s, TEST_PLAYER_ID)!;
    expect(sum).not.toBeNull();
    expect(sum.awayTicks).toBe(s.tick - leftAt);
    expect(sum.completed).toHaveLength(1);
    expect(sum.completed[0]).toMatchObject({ building: "mineMetal", toLevel: 2, nom: "Mine de métal" });
    expect(sum.produced.metal).toBeGreaterThan(0);
    expect(sum.lost.metal).toBe(0);
  });

  it("rapporte la production perdue quand l'entrepot est plein", () => {
    const s = initStore();
    connectPlayer(s, TEST_PLAYER_ID);
    s.planets[0].stock.metal = 249_990; // presque plein
    disconnectPlayer(s, TEST_PLAYER_ID);
    advance(s, 3_600);
    const sum = connectPlayer(s, TEST_PLAYER_ID)!;
    expect(sum.lost.metal).toBeGreaterThan(1_000);
    expect(sum.produced.metal).toBeLessThan(20); // il n'y avait que 10 de place
  });

  it("le resume n'est montre qu'une fois, et pas a un second onglet", () => {
    const s = initStore();
    advance(s, 1_000);
    expect(connectPlayer(s, TEST_PLAYER_ID)).not.toBeNull();
    expect(connectPlayer(s, TEST_PLAYER_ID)).toBeNull(); // 2e onglet
    disconnectPlayer(s, TEST_PLAYER_ID);
    disconnectPlayer(s, TEST_PLAYER_ID);
    advance(s, 50);
    expect(connectPlayer(s, TEST_PLAYER_ID)).toBeNull(); // absence courte
  });
});
