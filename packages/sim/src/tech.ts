/** E1 - Arbre de technologies : specialisations exclusives, 12 max par saison (H2/H3). */

export type TechFamille = "militaire" | "economie" | "deplacement" | "renseignement";

export interface TechDef {
  id: string;
  nom: string;
  famille: TechFamille;
  coutRechercheH: number;
  prerequis: string[];
  /** ids des technologies mutuellement exclusives */
  exclusifAvec: string[];
  effet: string;
}

export const TECHS: TechDef[] = [
  { id: "blindage", nom: "Blindage", famille: "militaire", coutRechercheH: 6, prerequis: [], exclusifAvec: [], effet: "+15% coque" },
  { id: "chargeur", nom: "Chargeur lourd", famille: "militaire", coutRechercheH: 8, prerequis: ["blindage"], exclusifAvec: ["essaim"], effet: "+25% arme croiseur/cuirasse" },
  { id: "essaim",   nom: "Doctrine essaim", famille: "militaire", coutRechercheH: 8, prerequis: ["blindage"], exclusifAvec: ["chargeur"], effet: "+25% arme intercepteur, +1 tir rapide" },
  { id: "logistique", nom: "Logistique", famille: "economie", coutRechercheH: 5, prerequis: [], exclusifAvec: [], effet: "+10% production mines" },
  { id: "entrepotAv", nom: "Entreposage avance", famille: "economie", coutRechercheH: 6, prerequis: ["logistique"], exclusifAvec: [], effet: "+25% plafond de stockage" },
  { id: "silo",       nom: "Silo camoufle", famille: "economie", coutRechercheH: 7, prerequis: ["entrepotAv"], exclusifAvec: [], effet: "30% des ressources against pillage" },
  { id: "moteurIon",   nom: "Moteur ionique", famille: "deplacement", coutRechercheH: 5, prerequis: [], exclusifAvec: [], effet: "-15% temps de trajet" },
  { id: "cryoReserves", nom: "Reserves cryogeniques", famille: "deplacement", coutRechercheH: 6, prerequis: ["moteurIon"], exclusifAvec: ["nervures"], effet: "-20% conso carburant" },
  { id: "nervures",    nom: "Couloirs de nervures", famille: "deplacement", coutRechercheH: 9, prerequis: ["moteurIon"], exclusifAvec: ["cryoReserves"], effet: "trajectoire masquee (F3)" },
  { id: "crypto",   nom: "Cryptanalyse", famille: "renseignement", coutRechercheH: 4, prerequis: [], exclusifAvec: [], effet: "+15% fiabilite des rapports" },
  { id: "contre",   nom: "Contre-espionnage", famille: "renseignement", coutRechercheH: 6, prerequis: ["crypto"], exclusifAvec: ["silence"], effet: "espionnage ennemi rate a 60%" },
  { id: "silence",  nom: "Silence radio", famille: "renseignement", coutRechercheH: 7, prerequis: ["crypto"], exclusifAvec: ["contre"], effet: "flotte invisible hors phalange" },
];

export const MAX_TECHS_SEASON = 12;

export function prerequisitesMet(chosen: string[], def: TechDef): boolean {
  return def.prerequis.every((p) => chosen.includes(p));
}

export function exclusivityRespected(chosen: string[], def: TechDef): boolean {
  return !chosen.some((id) => def.exclusifAvec.includes(id));
}

/** Regle complete de recherche d'une technologie (server-first). */
export function canResearch(chosen: string[], def: TechDef): boolean {
  return !chosen.includes(def.id) && chosen.length < MAX_TECHS_SEASON && prerequisitesMet(chosen, def) && exclusivityRespected(chosen, def);
}
