/** E1 - Serveur minimal : tick 1 s + WebSocket. Les routes Joueurs build/raid arrivent en E2/E3. */

import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { initStore, stepStore } from "./store.js";

const state = initStore();
const PORT = Number(process.env.PORT ?? 8080);

// tick moteur : 1 tick = 1 seconde (spec N1)
setInterval(() => {
  stepStore(state);
  pushTick();
}, 1000);

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true, tick: state.tick }));
});

const wss = new WebSocketServer({ server: httpServer });
const clients = new Set<(msg: string) => void>();

wss.on("connection", (ws) => {
  const send = (msg: string) => ws.readyState === 1 && ws.send(msg);
  clients.add(send);
  send(JSON.stringify({ kind: "hello", tick: state.tick }));
  ws.on("message", (raw) => {
    // server-first : toute decision ponderee arrive ici pour validation (N4)
    state.events.push({ tick: state.tick, kind: "client-message", payload: String(raw) });
  });
  ws.on("close", () => clients.delete(send));
});

function pushTick() {
  const msg = JSON.stringify({ kind: "tick", tick: state.tick });
  for (const send of clients) send(msg);
}

httpServer.listen(PORT, () => console.log(`server up on :${PORT}`));
