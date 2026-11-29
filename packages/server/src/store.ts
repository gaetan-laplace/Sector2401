/** E2 - Store en memoire. La persistance (PostgreSQL) arrive plus tard ; server-first (N4). */

import { buildingName, createStarterPlanet, Fleet, Planet, Player, ResourceId, ReturnSummary, runTick } from "@sector2401/sim";

export const TEST_PLAYER_ID = "joueur-test";
export const TEST_PLANET_ID = "planete-test";
const EVENT_LOG_MAX = 1_000;

export interface GameEvent { tick: number; kind: string; payload: unknown }

type Stock = Record<ResourceId, number>;
const RESOURCES: ResourceId[] = ["metal", "cristal", "carburant", "exotique"];
const zero = (): Stock => ({ metal: 0, cristal: 0, carburant: 0, exotique: 0 });

/** En dessous de 5 minutes d'absence (simple rechargement de page), on n'ouvre pas de resume. */
export const AWAY_SUMMARY_MIN_TICKS = 300;

/** Suivi de presence : ce qui s'est passe pendant que le joueur n'etait pas connecte. */
export interface Presence {
  connections: number;
  awaySince: number;
  stockAtLeave: Stock;
  lost: Stock;
  completed: ReturnSummary["completed"];
}

export interface GameState {
  tick: number;
  presence: Map<string, Presence>;
  players: Map<string, Player>;
  planets: Planet[];
  fleets: Fleet[];
  /** journal borne des actions sensibles : le serveur est la seule source de verite */
  events: GameEvent[];
}

export function logEvent(state: GameState, kind: string, payload: unknown): void {
  state.events.push({ tick: state.tick, kind, payload });
  if (state.events.length > EVENT_LOG_MAX) state.events.shift();
}

/** E2 : un compte de test avec une planete de depart. Les vrais comptes arrivent en E7. */
export function initStore(): GameState {
  const state: GameState = { tick: 0, presence: new Map(), players: new Map(), planets: [], fleets: [], events: [] };
  state.players.set(TEST_PLAYER_ID, {
    id: TEST_PLAYER_ID, pseudo: "testeur", allianceTag: null, createdAtTick: 0,
    points: { global: 0, militaire: 0, recherche: 0, economie: 0, batailles: 0 },
    technologieChoisies: [], jetonsSaison: [],
  });
  state.planets.push(createStarterPlanet(TEST_PLANET_ID, "1-1", 4, TEST_PLAYER_ID, 0));
  state.presence.set(TEST_PLAYER_ID, { connections: 0, awaySince: 0, stockAtLeave: totalStock(state, TEST_PLAYER_ID), lost: zero(), completed: [] });
  return state;
}

function totalStock(state: GameState, playerId: string): Stock {
  const t = zero();
  for (const p of state.planets) if (p.ownerId === playerId) for (const r of RESOURCES) t[r] += p.stock[r];
  return t;
}

/** Une connexion s'ouvre. Renvoie le resume de retour si le joueur etait absent assez longtemps. */
export function connectPlayer(state: GameState, playerId: string): ReturnSummary | null {
  const pr = state.presence.get(playerId);
  if (!pr) return null;
  pr.connections += 1;
  if (pr.connections > 1) return null; // deja present dans un autre onglet
  const awayTicks = state.tick - pr.awaySince;
  let summary: ReturnSummary | null = null;
  if (awayTicks >= AWAY_SUMMARY_MIN_TICKS) {
    const now = totalStock(state, playerId);
    const produced = zero();
    for (const r of RESOURCES) produced[r] = Math.max(0, now[r] - pr.stockAtLeave[r]);
    summary = { awayTicks, completed: pr.completed, produced, lost: pr.lost };
  }
  pr.lost = zero();
  pr.completed = [];
  return summary;
}

/** Une connexion se ferme. Quand la derniere part, on memorise l'etat pour le prochain resume. */
export function disconnectPlayer(state: GameState, playerId: string): void {
  const pr = state.presence.get(playerId);
  if (!pr || pr.connections === 0) return;
  pr.connections -= 1;
  if (pr.connections === 0) {
    pr.awaySince = state.tick;
    pr.stockAtLeave = totalStock(state, playerId);
    pr.lost = zero();
    pr.completed = [];
  }
}

/** Un pas de simulation serveur : avance le monde d'un tick. */
export function stepStore(state: GameState): void {
  state.tick += 1;
  const report = runTick({ tick: state.tick, planets: state.planets });
  // on accumule ce qui se passe pour les joueurs absents (resume de retour)
  for (const [playerId, pr] of state.presence) {
    if (pr.connections > 0) continue;
    const owns = (planetId: string) => state.planets.find((p) => p.id === planetId)?.ownerId === playerId;
    for (const [planetId, lost] of Object.entries(report.lost)) {
      if (owns(planetId)) for (const r of RESOURCES) pr.lost[r] += lost[r];
    }
    for (const c of report.completed) {
      if (owns(c.planetId)) pr.completed.push({ planetId: c.planetId, building: c.building, nom: buildingName(c.building), toLevel: c.toLevel, atTick: state.tick });
    }
  }
}
