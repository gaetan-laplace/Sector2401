/** E3 - Coque de l'application : navigation (sidebar desktop / onglets bas mobile), barre de ressources, ecrans. */

import { useEffect, useState } from "react";
import "./styles.css";
import { Icon, IconName, ResourceBar } from "./ui";
import { EmpireScreen, PlanetScreen, ReturnSummaryDialog } from "./views";
import { useGame } from "./useGame";

type Tab = "empire" | "planet" | "fleet" | "galaxy";

const NAV: { tab: Tab; label: string; icon: IconName; ready: boolean }[] = [
  { tab: "empire", label: "Empire", icon: "empire", ready: true },
  { tab: "planet", label: "Planète", icon: "planet", ready: true },
  { tab: "fleet", label: "Flotte", icon: "fleet", ready: false },
  { tab: "galaxy", label: "Galaxie", icon: "galaxy", ready: false },
];

export function App() {
  const { state, dispatch, build } = useGame();
  const [tab, setTab] = useState<Tab>("empire");
  const [selected, setSelected] = useState<string | null>(null);

  const planets = state.planetOrder.map((id) => state.planets[id]);
  const current = planets.find((p) => p.id === selected) ?? planets[0] ?? null;

  // les notifications disparaissent seules ; jamais de relance
  useEffect(() => {
    if (!state.notice) return;
    const t = setTimeout(() => dispatch({ type: "dismiss_notice" }), 4_000);
    return () => clearTimeout(t);
  }, [state.notice, dispatch]);

  const open = (id: string) => { setSelected(id); setTab("planet"); };

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">SECTOR<span className="brand-num">2401</span></span>
        <span className={`link link-${state.connection}`} role="status">
          <span className="dot" />
          {state.connection === "open" ? "Liaison active" : state.connection === "connecting" ? "Connexion…" : "Reconnexion…"}
        </span>
      </header>

      <ResourceBar view={current} />

      <nav className="nav" aria-label="Navigation principale">
        {NAV.map((n) => (
          <button
            key={n.tab}
            className={`nav-item${tab === n.tab ? " nav-active" : ""}`}
            disabled={!n.ready}
            aria-current={tab === n.tab ? "page" : undefined}
            onClick={() => setTab(n.tab)}
          >
            <Icon name={n.icon} />
            <span className="nav-label">{n.label}</span>
            {!n.ready && <span className="nav-soon">bientôt</span>}
          </button>
        ))}
        <div className="nav-foot muted">tick {state.tick ?? "—"}</div>
      </nav>

      <main className="main">
        {state.connection === "closed" && planets.length > 0 && (
          <div className="banner" role="status">Liaison perdue. Rien n'est perdu : ton empire continue de produire. Reconnexion en cours…</div>
        )}
        {!current ? (
          <p className="muted">Établissement de la liaison avec le serveur…</p>
        ) : tab === "empire" ? (
          <EmpireScreen planets={planets} onOpen={open} />
        ) : (
          <PlanetScreen view={current} onBuild={build} />
        )}
      </main>

      {state.notice && (
        <div className={`toast toast-${state.notice.tone}`} role="status" aria-live="polite">
          <Icon name={state.notice.tone === "ok" ? "check" : "alert"} size={18} />
          <span>{state.notice.text}</span>
        </div>
      )}
      {state.summary && <ReturnSummaryDialog summary={state.summary} onClose={() => dispatch({ type: "dismiss_summary" })} />}
    </div>
  );
}
