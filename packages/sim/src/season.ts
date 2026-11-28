/** E1 - Saisons : cycles, seuils de victoire mixtes (B1/B4). */

import { Points } from "./types";

export type SeasonPhase = "lobby" | "active" | "cloturee";

export interface SeasonConfig {
  numero: number;
  seed: number;
  dureeTotaleTicks: number;  // 2 semaines = 1_209_600 ticks
  seuils: Points;
  revelationSeuilsTick: number; // mi-saison (spec figee)
}

export interface SeasonState {
  phase: SeasonPhase;
  config: SeasonConfig;
  tickDebut: number;
}

export function seasonTick(s: SeasonState, tick: number): number {
  return tick - s.tickDebut;
}

/** Victoire : les 5 seuils (concept 1.5, spec figee). */
export function victoryAchieved(points: Points, seuils: Points): boolean {
  return (
    points.global >= seuils.global &&
    points.militaire >= seuils.militaire &&
    points.recherche >= seuils.recherche &&
    points.economie >= seuils.economie &&
    points.batailles >= seuils.batailles
  );
}

/** Compte dormant (L2) : 10 jours sans connexion. */
export const DORMANT_AFTER_TICKS = 10 * 86400;
export function isDormant(lastSeenTick: number, tick: number): boolean {
  return tick - lastSeenTick > DORMANT_AFTER_TICKS;
}

/** Titres permanents (metaprogression B6). */
export const TITRES = ["Stratège suprême", "As du renseignement", "Bâtisseur", "Premier contact"] as const;
