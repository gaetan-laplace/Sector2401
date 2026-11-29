/** E2 - Constantes de balance de l'economie. Un seul endroit a modifier pour recalibrer.
 *  Valeurs validees par `npm run balance` (voir docs/balance-e2.md). */

import type { ResourceId } from "./types";

export interface Balance {
  /** Croissance de production par niveau de mine (production = base x niveau x g^(niveau-1)). */
  productionGrowth: number;
  /** Production de base niveau 1, par heure (spec 10.3). */
  baseOutput: Record<ResourceId, number>;
  energy: {
    /** Demande d'energie d'un producteur de niveau L : use x L x growth^L. */
    usePerLevel: number;
    /** Offre d'une centrale solaire de niveau C (slot 4) : supply x C x growth^C. */
    supplyPerLevel: number;
    growth: number;
  };
  /** Multiplicateur applique a tous les couts de base des batiments (annexe 10.2). 1 = valeurs brutes de la spec. */
  buildingCostScale: number;
  /** Nombre maximum de chantiers en file par planete (le premier tourne, les suivants s'enchainent). */
  queueLimit: number;
  storage: {
    /** Plafond par niveau d'entrepot (spec 10.3). */
    perLevel: number;
    /** Plafond plancher sans entrepot : une planete neuve ne perd pas toute sa production. */
    floor: number;
  };
}

export const BALANCE: Balance = {
  productionGrowth: 1.15,
  baseOutput: { metal: 1_100, cristal: 520, carburant: 260, exotique: 2 },
  energy: { usePerLevel: 20, supplyPerLevel: 40, growth: 1.1 },
  buildingCostScale: 10,
  queueLimit: 3,
  storage: { perLevel: 250_000, floor: 50_000 },
};

/** Croissance des couts et des durees par niveau (spec 4.6). */
export const COST_GROWTH = 1.45;
export const DURATION_GROWTH = 1.35;
