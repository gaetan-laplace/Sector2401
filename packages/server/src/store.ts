/** E1 - Store en memoire. La persistance (PostgreSQL) arrive en E4 ; server-first (N4). */

import { Fleet, Planet, Player, runTick, produce, processQueues } from "@sector2401/sim";

export interface GameState {
  tick: number;
  players: Map<string, Player>;
  planets: Planet[];
  fleets: Fleet[];
  /** journal des ticks executes : le serveur est la seule source de verite */
  events: { tick: number; kind: string; payload: unknown }[];
}

export function initStore(): GameState {
  return { tick: 0, players: new Map(), planets: [], fleets: [], events: [] };
}

/** Un pas de simulation serveur : avance le monde d'un tick. */
export function stepStore(state: GameState): void {
  state.tick += 1;
  runTick({ tick: state.tick, planets: state.planets });
}
