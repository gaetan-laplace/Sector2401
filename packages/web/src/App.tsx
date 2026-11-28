/** E1 - Client minimal : affiche le tick du serveur. Vue galaxie neo-terminal en E5. */

import { useEffect, useState } from "react";

export function App() {
  const [tick, setTick] = useState<number | null>(null);
  const [connecte, setConnecte] = useState(false);

  useEffect(() => {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onopen = () => setConnecte(true);
    ws.onclose = () => setConnecte(false);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.kind === "tick" || msg.kind === "hello") setTick(msg.tick);
      } catch {
        /* ignore */
      }
    };
    return () => ws.close();
  }, []);

  return (
    <main style={{ background: "#0b0f14", color: "#37e0c8", fontFamily: "monospace", minHeight: "100vh", padding: 24 }}>
      <h1 style={{ color: "#ffb454" }}>SECTOR2401</h1>
      <p>{connecte ? "LIAISON : ACTIVE" : "LIAISON : PERDUE"}</p>
      <p>TICK SERVEUR : {tick ?? "..."}</p>
    </main>
  );
}
