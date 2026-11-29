/** E3 - Etat client : le miroir de ce que dit le serveur. Pur, testable, sans effet de bord. */

import type { PlanetView, ReturnSummary, ServerMessage } from "@sector2401/sim";
import { refusalText } from "./format";

export type Connection = "connecting" | "open" | "closed";

export interface Notice { id: number; tone: "ok" | "warn"; text: string }

export interface ClientState {
  connection: Connection;
  tick: number | null;
  planets: Record<string, PlanetView>;
  planetOrder: string[];
  summary: ReturnSummary | null;
  notice: Notice | null;
  noticeSeq: number;
}

export type Action =
  | { type: "connection"; connection: Connection }
  | { type: "server"; msg: ServerMessage }
  | { type: "dismiss_summary" }
  | { type: "dismiss_notice" };

export const initialState: ClientState = {
  connection: "connecting", tick: null, planets: {}, planetOrder: [], summary: null, notice: null, noticeSeq: 0,
};

function withPlanet(s: ClientState, view: PlanetView): ClientState {
  return {
    ...s,
    planets: { ...s.planets, [view.id]: view },
    planetOrder: s.planetOrder.includes(view.id) ? s.planetOrder : [...s.planetOrder, view.id],
  };
}

export function reducer(s: ClientState, a: Action): ClientState {
  switch (a.type) {
    case "connection":
      return { ...s, connection: a.connection };
    case "dismiss_summary":
      return { ...s, summary: null };
    case "dismiss_notice":
      return { ...s, notice: null };
    case "server": {
      const m = a.msg;
      switch (m.kind) {
        case "hello": return { ...s, tick: m.tick };
        case "tick": return { ...s, tick: m.tick };
        case "planet": return withPlanet(s, m.view);
        case "return_summary": return { ...s, summary: m.summary };
        case "build_result": {
          const id = s.noticeSeq + 1;
          if (m.ok) {
            const last = m.view.queue[m.view.queue.length - 1];
            const text = last ? `Chantier lancé : ${last.nom} → niveau ${last.toLevel}.` : "Chantier lancé.";
            return { ...withPlanet(s, m.view), noticeSeq: id, notice: { id, tone: "ok", text } };
          }
          const next = m.view ? withPlanet(s, m.view) : s;
          return { ...next, noticeSeq: id, notice: { id, tone: "warn", text: refusalText(m.reason) } };
        }
        case "error":
          return { ...s, noticeSeq: s.noticeSeq + 1, notice: { id: s.noticeSeq + 1, tone: "warn", text: "Message refusé par le serveur." } };
      }
    }
  }
}
