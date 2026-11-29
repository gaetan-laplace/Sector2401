/** E1 - Catalogues : batiments, vaisseaux. Les constantes de croissance sont dans balance.ts. */

import { BALANCE, Balance, COST_GROWTH, DURATION_GROWTH } from "./balance";

export type ShipKey =
  | "sonde" | "transport_leger" | "transport_lourd" | "intercepteur"
  | "croiseur" | "cuirasse" | "recycleur" | "colonisateur";

export interface ShipDef {
  key: ShipKey;
  nom: string;
  arme: number;            // degats moyens / round (±10%)
  bouclier: number;        // absorbe, regenere entre rounds
  coque: number;
  capacite: number;
  consoCarburant: number;  // par unite, par unite de distance, vitesse standard
  rapidfire: Partial<Record<ShipKey, number>>; // cibles -> tirs supplementaires
  cout: { metal: number; cristal: number; carburant?: number };
  dureeConstructionH: number;
}

/** 8 types de vaisseaux V1 (spec figee). */
export const SHIPS: Record<ShipKey, ShipDef> = {
  sonde:            { key: "sonde", nom: "Sonde", arme: 0.1, bouclier: 0, coque: 1, capacite: 0, consoCarburant: 1, rapidfire: {}, cout: { metal: 0, cristal: 300, carburant: 100 }, dureeConstructionH: 0.1 },
  transport_leger:  { key: "transport_leger", nom: "Transport léger", arme: 5, bouclier: 10, coque: 40, capacite: 5_000, consoCarburant: 10, rapidfire: {}, cout: { metal: 2_000, cristal: 2_000, carburant: 200 }, dureeConstructionH: 0.5 },
  transport_lourd:  { key: "transport_lourd", nom: "Transport lourd", arme: 5, bouclier: 25, coque: 120, capacite: 25_000, consoCarburant: 50, rapidfire: {}, cout: { metal: 6_000, cristal: 6_000, carburant: 500 }, dureeConstructionH: 1 },
  intercepteur:     { key: "intercepteur", nom: "Intercepteur", arme: 50, bouclier: 10, coque: 70, capacite: 50, consoCarburant: 20, rapidfire: { transport_leger: 3, sonde: 5, recycleur: 3 }, cout: { metal: 3_000, cristal: 1_000, carburant: 250 }, dureeConstructionH: 0.4 },
  croiseur:         { key: "croiseur", nom: "Croiseur", arme: 400, bouclier: 50, coque: 800, capacite: 800, consoCarburant: 75, rapidfire: { intercepteur: 3, sonde: 5, recycleur: 3 }, cout: { metal: 20_000, cristal: 7_000, carburant: 1_500 }, dureeConstructionH: 1.2 },
  cuirasse:         { key: "cuirasse", nom: "Cuirassé", arme: 2_000, bouclier: 200, coque: 6_000, capacite: 500, consoCarburant: 250, rapidfire: {}, cout: { metal: 60_000, cristal: 15_000, carburant: 3_500 }, dureeConstructionH: 3 },
  recycleur:        { key: "recycleur", nom: "Recycleur", arme: 1, bouclier: 10, coque: 800, capacite: 20_000, consoCarburant: 300, rapidfire: {}, cout: { metal: 10_000, cristal: 6_000, carburant: 2_000 }, dureeConstructionH: 1 },
  colonisateur:     { key: "colonisateur", nom: "Colonisateur", arme: 0, bouclier: 100, coque: 800, capacite: 7_500, consoCarburant: 1_000, rapidfire: {}, cout: { metal: 10_000, cristal: 20_000, carburant: 2_500 }, dureeConstructionH: 2 },
};

export type BuildingKey =
  | "mineMetal" | "mineCristal" | "synthCarburant" | "entrepot" | "centraleSolaire"
  | "caserne" | "atelier" | "laboratoire" | "siloBlinde" | "sondeur" | "phalange" | "yardLunaire";

export interface BuildingDef {
  key: BuildingKey;
  nom: string;
  coutBase: { metal: number; cristal: number };
  effet: string;
  dureeBaseH: number;
}

export const BUILDINGS: BuildingDef[] = [
  { key: "mineMetal", nom: "Mine de métal", coutBase: { metal: 320, cristal: 120 }, effet: "+metal", dureeBaseH: 1 },
  { key: "mineCristal", nom: "Mine de cristal", coutBase: { metal: 220, cristal: 180 }, effet: "+cristal", dureeBaseH: 1.2 },
  { key: "synthCarburant", nom: "Synthétiseur de carburant", coutBase: { metal: 260, cristal: 160 }, effet: "+carburant", dureeBaseH: 1.1 },
  { key: "entrepot", nom: "Entrepôt", coutBase: { metal: 400, cristal: 300 }, effet: "plafond de stockage", dureeBaseH: 0.8 },
  { key: "centraleSolaire", nom: "Centrale solaire", coutBase: { metal: 180, cristal: 340 }, effet: "energie", dureeBaseH: 1 },
  { key: "caserne", nom: "Caserne", coutBase: { metal: 600, cristal: 400 }, effet: "defenses statiques", dureeBaseH: 1.5 },
  { key: "atelier", nom: "Atelier spatial", coutBase: { metal: 900, cristal: 700 }, effet: "construction de flotte", dureeBaseH: 2 },
  { key: "laboratoire", nom: "Laboratoire", coutBase: { metal: 800, cristal: 900 }, effet: "recherche", dureeBaseH: 1.6 },
  { key: "siloBlinde", nom: "Silo blindé", coutBase: { metal: 1_200, cristal: 800 }, effet: "20-30% des ressources a l'abri du pillage", dureeBaseH: 1.5 },
  { key: "sondeur", nom: "Centre du sondeur", coutBase: { metal: 700, cristal: 1_000 }, effet: "+fiabilite espionnage", dureeBaseH: 1.4 },
  { key: "phalange", nom: "Phalange de capteurs", coutBase: { metal: 1_500, cristal: 1_500 }, effet: "visualisation des flottes proches", dureeBaseH: 2 },
  { key: "yardLunaire", nom: "Chantier lunaire", coutBase: { metal: 5_000, cristal: 5_000 }, effet: "batiments de lune", dureeBaseH: 4 },
];

/** Cout pour passer de `fromLevel` a `fromLevel + 1` : base x 1,45^fromLevel (spec D3).
 *  Niveau 0 -> 1 coute exactement le cout de base de la spec (annexe 10.2). */
export function buildingCost(def: BuildingDef, fromLevel: number, cfg: Balance = BALANCE): { metal: number; cristal: number } {
  const f = Math.pow(COST_GROWTH, fromLevel) * cfg.buildingCostScale;
  return { metal: Math.round(def.coutBase.metal * f), cristal: Math.round(def.coutBase.cristal * f) };
}

/** Duree pour passer de `fromLevel` a `fromLevel + 1` : base x 1,35^fromLevel, divisee par la taille du slot. */
export function buildingHours(def: BuildingDef, fromLevel: number, sizeFactor: number): number {
  return (def.dureeBaseH * Math.pow(DURATION_GROWTH, fromLevel)) / Math.max(0.5, sizeFactor);
}
