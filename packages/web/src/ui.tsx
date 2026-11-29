/** E3 - Briques d'interface : icones vectorielles ligne, jauges, barre de ressources. */

import type { PlanetView } from "@sector2401/sim";
import { fmt, fmtCompact, fmtDuration, RESOURCE_LABEL } from "./format";

export type IconName = "empire" | "planet" | "fleet" | "galaxy" | "alert" | "check" | "close";

const PATHS: Record<IconName, string> = {
  empire: "M3 20V10l5-4 5 4v10M13 20V4l8 6v10M7 20v-5h2v5",
  planet: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  fleet: "M12 2l4 10 4 3v4l-4-1-4 4-4-4-4 1v-4l4-3z",
  galaxy: "M12 12m-1 0a1 1 0 102 0 1 1 0 10-2 0M12 12c4-6 10-4 9 0s-8 6-9 0-8-4-9 0 5 6 9 0",
  alert: "M12 3l10 18H2zM12 10v5M12 18v.5",
  check: "M4 12l5 5 11-11",
  close: "M5 5l14 14M19 5L5 19",
};

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Meter({ value, max, label, tone = "cyan" }: { value: number; max: number; label: string; tone?: "cyan" | "amber" | "danger" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={`meter meter-${tone}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.round(max)} aria-valuenow={Math.round(value)}>
      <div className="meter-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

const RESOURCES = ["metal", "cristal", "carburant", "exotique"] as const;

/** Barre de ressources collante : stock, plafond, production par heure. */
export function ResourceBar({ view }: { view: PlanetView | null }) {
  return (
    <div className="resbar" role="group" aria-label="Ressources">
      {RESOURCES.map((r) => {
        const stock = view?.stock[r] ?? 0;
        const rate = view?.productionPerHour[r] ?? 0;
        const near = view ? stock >= view.cap * 0.9 && r !== "exotique" : false;
        return (
          <div key={r} className={`res res-${r}`}>
            <div className="res-head">
              <span className="res-name">{RESOURCE_LABEL[r]}</span>
              <span className="res-rate">+{fmtCompact(rate)}/h</span>
            </div>
            <div className="res-val">
              <span className="num-wide">{fmt(stock)}</span>
              <span className="num-compact">{fmtCompact(stock)}</span>
            </div>
            {r !== "exotique" && <Meter value={stock} max={view?.cap ?? 1} label={`${RESOURCE_LABEL[r]} : stock`} tone={near ? "amber" : "cyan"} />}
          </div>
        );
      })}
    </div>
  );
}

export function Duration({ ticks }: { ticks: number }) {
  return <span className="num">{fmtDuration(ticks)}</span>;
}
