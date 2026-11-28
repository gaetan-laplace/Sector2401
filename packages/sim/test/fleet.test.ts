import { describe, expect, it } from "vitest";
import { SHIP_MINUTES_PER_DISTANCE, fuelCost, travelHours, travelTicks } from "../src";

const one = (ship: keyof typeof SHIP_MINUTES_PER_DISTANCE) => [{ ship, count: 1 }];

describe("trajets recalibres E2", () => {
  it("15 systemes : de 30 min (sonde) a 2 h 30 (cuirasse), plus 180 h", () => {
    expect(travelHours(15, one("sonde"))).toBeCloseTo(0.5, 6);
    expect(travelHours(15, one("cuirasse"))).toBeCloseTo(2.5, 6);
  });
  it("la sonde est le vaisseau le plus rapide, le colonisateur le plus lent", () => {
    const vals = Object.values(SHIP_MINUTES_PER_DISTANCE);
    expect(SHIP_MINUTES_PER_DISTANCE.sonde).toBe(Math.min(...vals));
    expect(SHIP_MINUTES_PER_DISTANCE.colonisateur).toBe(Math.max(...vals));
  });
  it("le vaisseau le plus lent de la flotte impose son rythme", () => {
    const mixte = [{ ship: "intercepteur" as const, count: 5 }, { ship: "cuirasse" as const, count: 1 }];
    expect(travelHours(10, mixte)).toBeCloseTo(travelHours(10, one("cuirasse")), 9);
  });
  it("paliers de vitesse : lente x2, rapide x0,5", () => {
    const std = travelHours(20, one("croiseur"));
    expect(travelHours(20, one("croiseur"), "lente")).toBeCloseTo(2 * std, 9);
    expect(travelHours(20, one("croiseur"), "rapide")).toBeCloseTo(0.5 * std, 9);
  });
  it("travelTicks : entier, au moins 1", () => {
    expect(travelTicks(0, one("sonde"))).toBe(1);
    expect(travelTicks(15, one("sonde"))).toBe(1800);
  });
  it("le carburant croit avec la vitesse (spec 4.4)", () => {
    const f = [{ ship: "croiseur" as const, count: 10 }];
    expect(fuelCost(f, 15, "lente")).toBeLessThan(fuelCost(f, 15, "standard"));
    expect(fuelCost(f, 15, "standard")).toBeLessThan(fuelCost(f, 15, "rapide"));
  });
});
