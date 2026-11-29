/** E3 - Vues : Empire, Planete, resume de retour. Le client affiche et envoie des intentions, rien d'autre. */

import type { BuildingKey, PlanetView, ReturnSummary } from "@sector2401/sim";
import { decisions } from "./decisions";
import { climate, coords, fmt, fmtDuration, RESOURCE_LABEL } from "./format";
import { Duration, Icon, Meter } from "./ui";

const DESCRIPTIONS: Partial<Record<BuildingKey, string>> = {
  mineMetal: "Produit du métal : la base de tout ce qui se construit.",
  mineCristal: "Produit du cristal : composants et électronique.",
  synthCarburant: "Produit du carburant : le budget de tous tes déploiements.",
  centraleSolaire: "Alimente mines et synthétiseur. Sans énergie, la production chute.",
  entrepot: "Relève le plafond de stockage. Au-delà, la production est perdue.",
};

/** Batiments dont l'effet est deja actif dans la simulation. Les autres arrivent avec leur etape. */
export const ACTIVE_BUILDINGS: BuildingKey[] = ["mineMetal", "mineCristal", "synthCarburant", "centraleSolaire", "entrepot"];
const SOON: { key: BuildingKey; nom: string; note: string }[] = [
  { key: "siloBlinde", nom: "Silo blindé", note: "Pillage (E4)" },
  { key: "atelier", nom: "Atelier spatial", note: "Flotte (E4)" },
  { key: "caserne", nom: "Caserne", note: "Défenses (E5)" },
  { key: "laboratoire", nom: "Laboratoire", note: "Technologies (E9)" },
  { key: "sondeur", nom: "Centre du sondeur", note: "Espionnage (E6)" },
  { key: "phalange", nom: "Phalange de capteurs", note: "Espionnage (E6)" },
  { key: "yardLunaire", nom: "Chantier lunaire", note: "Colonisation (E8)" },
];

export function planetName(v: PlanetView): string {
  return `Colonie ${coords(v.systemKey, v.slot)}`;
}

function DecisionList({ view }: { view: PlanetView }) {
  const list = decisions(view);
  if (list.length === 0) return null;
  return (
    <ul className="decisions" aria-label="Décisions en attente">
      {list.map((d) => (
        <li key={d.id} className={`decision decision-${d.tone}`}>
          <Icon name="alert" size={18} />
          <span>{d.text}</span>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------ EMPIRE ------------------------------ */

export function EmpireScreen({ planets, onOpen }: { planets: PlanetView[]; onOpen: (id: string) => void }) {
  const total = { metal: 0, cristal: 0, carburant: 0 };
  for (const p of planets) {
    total.metal += p.productionPerHour.metal;
    total.cristal += p.productionPerHour.cristal;
    total.carburant += p.productionPerHour.carburant;
  }
  return (
    <section aria-labelledby="h-empire">
      <h1 id="h-empire" className="screen-title">Empire</h1>
      <div className="panel">
        <h2 className="panel-title">Production totale</h2>
        <div className="totals">
          {(["metal", "cristal", "carburant"] as const).map((r) => (
            <div key={r} className={`total res-${r}`}>
              <span className="total-label">{RESOURCE_LABEL[r]}</span>
              <span className="total-val num">{fmt(total[r])}<small>/h</small></span>
            </div>
          ))}
        </div>
      </div>
      <h2 className="section-title">Planètes ({planets.length})</h2>
      <div className="cards">
        {planets.map((p) => {
          const head = p.queue[0];
          const list = decisions(p);
          return (
            <button key={p.id} className="planet-card" onClick={() => onOpen(p.id)} aria-label={`Ouvrir ${planetName(p)}`}>
              <div className="card-head">
                <span className="card-title">{planetName(p)}</span>
                <span className="muted">{climate(p.slot)}</span>
              </div>
              <div className="card-line">
                {head ? <>En cours : <strong>{head.nom} → niv. {head.toLevel}</strong> · <Duration ticks={head.remainingTicks} /></> : <span className="muted">Aucun chantier</span>}
              </div>
              <div className="card-line muted">File : {p.queue.length}/{p.queueLimit}</div>
              {list.length > 0 && (
                <div className={`card-alert decision-${list[0].tone}`}>
                  <Icon name="alert" size={16} /> {list[0].text}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------ PLANETE ------------------------------ */

function QueuePanel({ view }: { view: PlanetView }) {
  const free = Math.max(0, view.queueLimit - view.queue.length);
  return (
    <div className="panel">
      <h2 className="panel-title">Chantiers <span className="muted">{view.queue.length}/{view.queueLimit}</span></h2>
      <ol className="queue">
        {view.queue.map((q, i) => (
          <li key={`${q.building}-${q.toLevel}`} className={i === 0 ? "queue-item queue-active" : "queue-item"}>
            <span>{i === 0 ? "En cours" : `En attente ${i + 1}`} · <strong>{q.nom} → niv. {q.toLevel}</strong></span>
            <Duration ticks={q.remainingTicks} />
          </li>
        ))}
        {Array.from({ length: free }, (_, i) => (
          <li key={`free-${i}`} className="queue-item queue-free">Emplacement libre</li>
        ))}
      </ol>
    </div>
  );
}

function BuildingRow({ view, buildingKey, onBuild }: { view: PlanetView; buildingKey: BuildingKey; onBuild: (b: BuildingKey) => void }) {
  const opt = view.options.find((o) => o.building === buildingKey)!;
  const level = view.buildings[buildingKey];
  const queuedTo = view.queue.filter((q) => q.building === buildingKey).reduce((m, q) => Math.max(m, q.toLevel), level);
  const lacksMetal = opt.cost.metal > view.stock.metal;
  const lacksCristal = opt.cost.cristal > view.stock.cristal;
  const canOrder = opt.blocked === null;
  let hint: string | null = null;
  if (opt.blocked === "queue_full") hint = "File pleine : attends la fin d'un chantier.";
  else if (opt.blocked === "insufficient_resources") {
    hint = opt.affordableInTicks === null
      ? "Hors de portée : le coût dépasse le plafond de stockage. Agrandis l'entrepôt."
      : `Abordable dans ${fmtDuration(opt.affordableInTicks)}.`;
  }
  return (
    <li className="building">
      <div className="building-main">
        <div className="building-head">
          <span className="building-name">{opt.nom}</span>
          <span className="level num">Niv. {level}{queuedTo > level ? ` → ${queuedTo} en file` : ""}</span>
        </div>
        <p className="building-desc">{DESCRIPTIONS[buildingKey]}</p>
        <div className="cost">
          <span>Niv. {opt.toLevel} :</span>
          <span className={lacksMetal ? "lack" : ""}>{fmt(opt.cost.metal)} métal</span>
          <span className={lacksCristal ? "lack" : ""}>{fmt(opt.cost.cristal)} cristal</span>
          <span className="muted">· {fmtDuration(opt.ticks)}</span>
        </div>
        {hint && <p className="hint">{hint}</p>}
      </div>
      <button className="btn" disabled={!canOrder} onClick={() => onBuild(buildingKey)} aria-label={`Construire ${opt.nom} niveau ${opt.toLevel}`}>
        Construire
      </button>
    </li>
  );
}

export function PlanetScreen({ view, onBuild }: { view: PlanetView; onBuild: (planetId: string, b: BuildingKey) => void }) {
  const e = view.energy;
  return (
    <section aria-labelledby="h-planet">
      <h1 id="h-planet" className="screen-title">{planetName(view)} <span className="muted">· {climate(view.slot)}</span></h1>
      <DecisionList view={view} />

      <div className="grid-2">
        <div className="panel">
          <h2 className="panel-title">Stockage <span className="muted">plafond {fmt(view.cap)}</span></h2>
          {(["metal", "cristal", "carburant"] as const).map((r) => {
            const left = view.fullInTicks[r];
            return (
              <div key={r} className="store-row">
                <div className="store-head">
                  <span>{RESOURCE_LABEL[r]}</span>
                  <span className="num">{fmt(view.stock[r])}</span>
                </div>
                <Meter value={view.stock[r]} max={view.cap} label={`${RESOURCE_LABEL[r]} : stock`} tone={left !== null && left < 7_200 ? "amber" : left === null && view.productionPerHour[r] > 0 ? "danger" : "cyan"} />
                <div className="store-foot muted">+{fmt(view.productionPerHour[r])}/h{left !== null ? <> · plein dans {fmtDuration(left)}</> : view.productionPerHour[r] > 0 ? <> · plein</> : null}</div>
              </div>
            );
          })}
        </div>

        <div className="panel">
          <h2 className="panel-title">Énergie</h2>
          <Meter value={Math.min(e.supply, e.demand || e.supply)} max={e.demand || e.supply || 1} label="Alimentation en énergie" tone={e.ratio < 0.999 ? "amber" : "cyan"} />
          <div className="store-foot muted">{fmt(e.supply)} produite · {fmt(e.demand)} demandée · production à {Math.round(e.ratio * 100)} %</div>
        </div>
      </div>

      <QueuePanel view={view} />

      <div className="panel">
        <h2 className="panel-title">Bâtiments</h2>
        <ul className="buildings">
          {ACTIVE_BUILDINGS.map((k) => <BuildingRow key={k} view={view} buildingKey={k} onBuild={(b) => onBuild(view.id, b)} />)}
        </ul>
      </div>

      <div className="panel">
        <h2 className="panel-title">Bientôt disponibles</h2>
        <ul className="soon">
          {SOON.map((s) => (
            <li key={s.key}><span>{s.nom}</span> <span className="muted">{s.note}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------- RESUME DE RETOUR ------------------------- */

export function ReturnSummaryDialog({ summary, onClose }: { summary: ReturnSummary; onClose: () => void }) {
  const lostAny = summary.lost.metal + summary.lost.cristal + summary.lost.carburant > 0.5;
  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="h-return">
        <h2 id="h-return" className="dialog-title">Pendant ton absence <span className="muted">· {fmtDuration(summary.awayTicks)}</span></h2>
        <p className="muted small">Rien n'a été détruit. Voici ce qui s'est passé.</p>

        <h3 className="section-title">Chantiers terminés</h3>
        {summary.completed.length === 0 ? <p className="muted">Aucun.</p> : (
          <ul className="summary-list">
            {summary.completed.map((c, i) => (
              <li key={i}><Icon name="check" size={16} /> {c.nom} → niveau {c.toLevel}</li>
            ))}
          </ul>
        )}

        <h3 className="section-title">Ressources produites</h3>
        <ul className="summary-list">
          {(["metal", "cristal", "carburant"] as const).map((r) => (
            <li key={r}><span>{RESOURCE_LABEL[r]}</span> <strong className="num">+{fmt(summary.produced[r])}</strong></li>
          ))}
        </ul>

        {lostAny && (
          <div className="decision decision-warn">
            <Icon name="alert" size={18} />
            <span>
              Production perdue, entrepôts pleins : {(["metal", "cristal", "carburant"] as const).filter((r) => summary.lost[r] > 0.5).map((r) => `${fmt(summary.lost[r])} ${RESOURCE_LABEL[r].toLowerCase()}`).join(", ")}.
              Agrandis l'entrepôt ou dépense avant de partir.
            </span>
          </div>
        )}
        <button className="btn btn-primary" onClick={onClose} autoFocus>Reprendre</button>
      </div>
    </div>
  );
}
