/** E3 - Formatage d'affichage uniquement. Aucune regle de jeu ici (regle d'or : le client ne calcule rien). */

import type { BuildRefusal } from "@sector2401/sim";

const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

export const fmt = (n: number): string => nf.format(Math.floor(n));

/** 1 234 -> "1,2 k", 3 400 000 -> "3,4 M" : pour les barres compactes sur mobile. */
export function fmtCompact(n: number): string {
  const v = Math.floor(n);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(".", ",")} M`;
  if (v >= 10_000) return `${Math.floor(v / 1_000)} k`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(".", ",")} k`;
  return String(v);
}

/** Duree en ticks (1 tick = 1 s) -> "45 s", "12 min 05 s", "2 h 14 min", "3 j 4 h". */
export function fmtDuration(ticks: number): string {
  const t = Math.max(0, Math.round(ticks));
  if (t < 60) return `${t} s`;
  if (t < 3_600) return `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, "0")} s`;
  if (t < 86_400) return `${Math.floor(t / 3_600)} h ${String(Math.floor((t % 3_600) / 60)).padStart(2, "0")} min`;
  return `${Math.floor(t / 86_400)} j ${Math.floor((t % 86_400) / 3_600)} h`;
}

/** systemKey "1-12" + slot 4 -> "[1:12:4]" */
export function coords(systemKey: string, slot: number): string {
  const [g, s] = systemKey.split("-");
  return `[${g}:${s}:${slot}]`;
}

export function climate(slot: number): string {
  return slot <= 2 ? "Brûlante" : slot <= 5 ? "Tempérée" : "Glacée";
}

export function refusalText(reason: BuildRefusal): string {
  switch (reason) {
    case "queue_full": return "File de chantiers pleine.";
    case "insufficient_resources": return "Ressources insuffisantes.";
    case "unknown_planet": return "Planète introuvable.";
  }
}

export const RESOURCE_LABEL = { metal: "Métal", cristal: "Cristal", carburant: "Carburant", exotique: "Exotique" } as const;
