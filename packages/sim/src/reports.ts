/** E1 - Rapports honnetes (combat, espionnage). La lisibilite est la signature. */

import { ResourceId } from "./types";
import { ShipKey } from "./catalog";

export interface RoundLog {
  round: number;
  tirs: { ship: ShipKey; tires: number; degats: number }[];
  pertesAttaquant: { ship: ShipKey; count: number }[];
  pertesDefenseur: { ship: ShipKey; count: number }[];
  degagerDeclenche: boolean;
  fuyards: { ship: ShipKey; count: number }[];
}

export interface CombatReport {
  id: string;
  tick: number;
  /** Le raid honnete : l'attaquant TOUJOURS identifie (2.4). */
  attaquant: { playerId: string; pseudo: string; position: string };
  defenseur: { playerId: string; pseudo: string | null; position: string };
  rounds: RoundLog[];
  issue: "victoireAttaquant" | "victoireDefenseur" | "repliAttaquant" | "retraitDefenseur";
  pillage: Partial<Record<ResourceId, number>> | null;
  pertes: { attaquant: { ship: ShipKey; count: number }[]; defenseur: { ship: ShipKey; count: number }[] };
  debris: { metal: number; cristal: number };
  causeDechiffre: string;
}

export interface EspionageReport {
  id: string;
  tick: number;
  cible: string;
  fiabilitePct: number;
  /** sous 100% : intervalles ; a 100% : valeurs exactes (E3/H4) */
  flotteEstimee: { ship: ShipKey; est: [number, number] | null; exact: number | null }[] | null;
  ressourcesEstimees: Partial<Record<ResourceId, [number, number] | number>> | null;
  /** detecte : mutualise comme chez OGame (F1) */
  detecte: boolean;
  sondes: number;
}
