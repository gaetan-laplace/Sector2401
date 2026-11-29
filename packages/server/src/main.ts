/** E2 - Serveur : tick 1 s + WebSocket. Les clients envoient des intentions (protocol.ts), jamais des resultats. */

import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { planetView } from "@sector2401/sim";
import { handleMessage, MAX_MESSAGE_BYTES, ServerMessage } from "./protocol.js";
import { connectPlayer, disconnectPlayer, initStore, stepStore, TEST_PLAYER_ID } from "./store.js";

const state = initStore();
const PORT = Number(process.env.PORT ?? 8080);
const MAX_MESSAGES_PER_SECOND = 10;

// tick moteur : 1 tick = 1 seconde (spec N1)
setInterval(() => {
  stepStore(state);
  pushTick();
}, 1000);

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true, tick: state.tick }));
});

const wss = new WebSocketServer({ server: httpServer, maxPayload: MAX_MESSAGE_BYTES });
const clients = new Set<(msg: ServerMessage) => void>();

wss.on("connection", (ws) => {
  const send = (msg: ServerMessage) => ws.readyState === 1 && ws.send(JSON.stringify(msg));
  clients.add(send);
  send({ kind: "hello", tick: state.tick });
  for (const p of state.planets.filter((x) => x.ownerId === TEST_PLAYER_ID)) send({ kind: "planet", view: planetView(p, state.tick) });
  const summary = connectPlayer(state, TEST_PLAYER_ID);
  if (summary) send({ kind: "return_summary", summary });

  // cadence limitee par connexion (N4)
  let windowStart = Date.now();
  let count = 0;
  ws.on("message", (raw) => {
    const now = Date.now();
    if (now - windowStart >= 1000) { windowStart = now; count = 0; }
    if (++count > MAX_MESSAGES_PER_SECOND) return;
    send(handleMessage(state, String(raw)));
  });
  ws.on("close", () => {
    clients.delete(send);
    disconnectPlayer(state, TEST_PLAYER_ID);
  });
});

function pushTick() {
  for (const send of clients) {
    send({ kind: "tick", tick: state.tick });
    for (const p of state.planets.filter((x) => x.ownerId === TEST_PLAYER_ID)) send({ kind: "planet", view: planetView(p, state.tick) });
  }
}

httpServer.listen(PORT, () => console.log(`server up on :${PORT}`));
