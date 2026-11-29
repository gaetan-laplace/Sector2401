/** E3 - Messages client <-> serveur, partages pour que les deux cotes restent d'accord. */

import type { BuildingKey } from "./catalog";
import type { PlanetView, ReturnSummary } from "./view";

export type ClientMessage =
  | { kind: "get_planet"; planetId: string }
  | { kind: "build"; planetId: string; building: BuildingKey };

export type BuildRefusal = "queue_full" | "insufficient_resources" | "unknown_planet";

export type ServerMessage =
  | { kind: "hello"; tick: number }
  | { kind: "tick"; tick: number }
  | { kind: "planet"; view: PlanetView }
  | { kind: "return_summary"; summary: ReturnSummary }
  | { kind: "build_result"; ok: true; view: PlanetView }
  | { kind: "build_result"; ok: false; reason: BuildRefusal; view?: PlanetView }
  | { kind: "error"; reason: "bad_message" | "unknown_kind" };
