/** E3 - "Aucun timer sans decision" : ce qui attend une decision du joueur, derive de la vue serveur. */

import type { PlanetView } from "@sector2401/sim";
import { fmtDuration, RESOURCE_LABEL } from "./format";

export interface Decision { id: string; tone: "warn" | "info"; text: string }

const SOON_TICKS = 2 * 3_600;

export function decisions(view: PlanetView): Decision[] {
  const out: Decision[] = [];

  // stockage : la production perdue est le cout de l'inaction
  const stocked = (["metal", "cristal", "carburant"] as const)
    .filter((r) => view.productionPerHour[r] > 0)
    .map((r) => ({ r, left: view.fullInTicks[r] }));
  const full = stocked.find((x) => x.left === null);
  if (full) {
    out.push({ id: "storage-full", tone: "warn", text: `Entrepôt plein (${RESOURCE_LABEL[full.r].toLowerCase()}) : la production est perdue. Dépense ou agrandis l'entrepôt.` });
  } else {
    const soon = stocked.filter((x) => x.left !== null && x.left < SOON_TICKS).sort((a, b) => a.left! - b.left!)[0];
    if (soon) out.push({ id: "storage-soon", tone: "info", text: `Entrepôt plein dans ${fmtDuration(soon.left!)} (${RESOURCE_LABEL[soon.r].toLowerCase()}).` });
  }

  if (view.energy.ratio < 0.999) {
    out.push({ id: "energy", tone: "warn", text: `Énergie insuffisante : production à ${Math.round(view.energy.ratio * 100)} %. Améliore la centrale solaire.` });
  }

  if (view.queue.length === 0) {
    out.push({ id: "queue-empty", tone: "info", text: "Aucun chantier en cours. Lance une construction." });
  }
  return out;
}
