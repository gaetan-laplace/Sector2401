import { describe, expect, it } from "vitest";
import { climate, coords, fmt, fmtCompact, fmtDuration, refusalText } from "../src/format";

describe("formatage", () => {
  it("durees lisibles", () => {
    expect(fmtDuration(0)).toBe("0 s");
    expect(fmtDuration(45)).toBe("45 s");
    expect(fmtDuration(125)).toBe("2 min 05 s");
    expect(fmtDuration(3_888)).toBe("1 h 04 min");
    expect(fmtDuration(86_400 + 4 * 3_600)).toBe("1 j 4 h");
    expect(fmtDuration(-5)).toBe("0 s");
  });
  it("nombres : separateur francais, jamais de decimales parasites", () => {
    expect(fmt(1234.9).replace(/\s/g, " ")).toBe("1 234");
    expect(fmtCompact(999)).toBe("999");
    expect(fmtCompact(1_375)).toBe("1,4 k");
    expect(fmtCompact(25_000)).toBe("25 k");
    expect(fmtCompact(3_400_000)).toBe("3,4 M");
  });
  it("coordonnees et climat", () => {
    expect(coords("1-12", 4)).toBe("[1:12:4]");
    expect(climate(1)).toBe("Brûlante");
    expect(climate(4)).toBe("Tempérée");
    expect(climate(7)).toBe("Glacée");
  });
  it("chaque refus a un texte", () => {
    for (const r of ["queue_full", "insufficient_resources", "unknown_planet"] as const) expect(refusalText(r).length).toBeGreaterThan(5);
  });
});
