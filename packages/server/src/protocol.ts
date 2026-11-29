/** E2 - Protocole client -> serveur. Le client envoie des INTENTIONS ; le serveur valide et resout (N4).
 *  Tout est valide ici : forme du message, propriete de la planete, regles de jeu. */

import { BUILDINGS, orderBuild, planetView } from "@sector2401/sim";
import type { BuildingKey, ServerMessage } from "@sector2401/sim";
import { GameState, logEvent, TEST_PLAYER_ID } from "./store.js";

export const MAX_MESSAGE_BYTES = 2_048;
export type { ServerMessage };

const BUILDING_KEYS = new Set<string>(BUILDINGS.map((b) => b.key));

/** E2 : toute connexion agit comme le joueur de test. E7 la remplacera par la session authentifiee. */
export function handleMessage(state: GameState, raw: string, playerId: string = TEST_PLAYER_ID): ServerMessage {
  if (raw.length > MAX_MESSAGE_BYTES) return { kind: "error", reason: "bad_message" };
  let msg: unknown;
  try { msg = JSON.parse(raw); } catch { return { kind: "error", reason: "bad_message" }; }
  if (typeof msg !== "object" || msg === null) return { kind: "error", reason: "bad_message" };
  const m = msg as Record<string, unknown>;

  if (m.kind === "get_planet") {
    const planet = state.planets.find((p) => p.id === m.planetId && p.ownerId === playerId);
    return planet ? { kind: "planet", view: planetView(planet, state.tick) } : { kind: "error", reason: "bad_message" };
  }

  if (m.kind === "build") {
    if (typeof m.planetId !== "string" || typeof m.building !== "string" || !BUILDING_KEYS.has(m.building)) {
      return { kind: "error", reason: "bad_message" };
    }
    const planet = state.planets.find((p) => p.id === m.planetId && p.ownerId === playerId);
    if (!planet) return { kind: "build_result", ok: false, reason: "unknown_planet" };
    const r = orderBuild(planet, m.building as BuildingKey, state.tick);
    logEvent(state, "build", { playerId, planetId: planet.id, building: m.building, ok: r.ok });
    const view = planetView(planet, state.tick);
    return r.ok ? { kind: "build_result", ok: true, view } : { kind: "build_result", ok: false, reason: r.reason, view };
  }

  return { kind: "error", reason: "unknown_kind" };
}
