/** E3 - Connexion WebSocket au serveur : reconnexion automatique, envoi d'intentions. */

import { useCallback, useEffect, useReducer, useRef } from "react";
import type { BuildingKey, ClientMessage, ServerMessage } from "@sector2401/sim";
import { initialState, reducer } from "./state";

const RECONNECT_MIN_MS = 1_000;
const RECONNECT_MAX_MS = 10_000;

export function useGame() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let closed = false;
    let retry = RECONNECT_MIN_MS;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      dispatch({ type: "connection", connection: "connecting" });
      const proto = location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${location.host}/ws`);
      wsRef.current = ws;
      ws.onopen = () => { retry = RECONNECT_MIN_MS; dispatch({ type: "connection", connection: "open" }); };
      ws.onmessage = (ev) => {
        try { dispatch({ type: "server", msg: JSON.parse(String(ev.data)) as ServerMessage }); } catch { /* message illisible : ignore */ }
      };
      ws.onclose = () => {
        dispatch({ type: "connection", connection: "closed" });
        if (closed) return;
        timer = setTimeout(connect, retry);
        retry = Math.min(retry * 2, RECONNECT_MAX_MS);
      };
    };
    connect();
    return () => { closed = true; if (timer) clearTimeout(timer); wsRef.current?.close(); };
  }, []);

  /** Le client envoie une intention ; c'est le serveur qui decide (N4). */
  const send = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }, []);

  const build = useCallback((planetId: string, building: BuildingKey) => send({ kind: "build", planetId, building }), [send]);

  return { state, dispatch, build };
}
