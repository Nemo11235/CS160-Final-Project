// Small stand-in for the socket.io client used by the multiplayer pages.
// It keeps the same emit/on API and event names as the original Node server
// (wordle/server/server.js), but talks over a plain WebSocket to a Cloudflare
// Durable Object, one per room: /api/room/<roomId>.
import { randomWord } from "./localApi";

function wsUrl(room) {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = process.env.REACT_APP_ROOM_HOST || window.location.host;
  return `${proto}//${host}/api/room/${encodeURIComponent(room)}`;
}

class RoomSocket {
  constructor() {
    this.handlers = {};
    this.ws = null;
    this.queue = [];
  }

  // Like socket.io's `on`: a component that re-renders registers its handler
  // again, so keep only the latest handler per event instead of stacking them.
  on(event, handler) {
    this.handlers[event] = handler;
  }

  off(event) {
    delete this.handlers[event];
  }

  dispatch(event, data) {
    if (event === "join_result" && data && data.word) {
      // Both players in a room guess the same word: the room keeps the first
      // player's word and hands it to whoever joins.
      localStorage.setItem("multiKeyword", data.word);
    }
    const handler = this.handlers[event];
    if (handler) handler(event === "join_result" ? Boolean(data && data.ok) : data);
  }

  send(event, data) {
    const msg = JSON.stringify({ event, data });
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(msg);
    else this.queue.push(msg);
  }

  emit(event, data) {
    if (event === "join_room") {
      this.leave();
      let word = localStorage.getItem("multiKeyword");
      if (!word || word.length !== 5) word = randomWord();
      const ws = new WebSocket(wsUrl(data.room));
      this.ws = ws;
      this.queue = [];
      ws.onopen = () => {
        ws.send(JSON.stringify({ event: "join_room", data: { ...data, word } }));
        this.queue.forEach((m) => ws.send(m));
        this.queue = [];
      };
      ws.onmessage = (e) => {
        try {
          const { event: name, data: payload } = JSON.parse(e.data);
          this.dispatch(name, payload);
        } catch (err) {
          console.error("Bad room message", err);
        }
      };
      ws.onerror = () => {
        if (this.ws === ws) this.dispatch("join_result", { ok: false, reason: "network" });
      };
      return;
    }
    this.send(event, data);
  }

  leave() {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.close();
      this.ws = null;
    }
  }
}

const socket = new RoomSocket();
export default socket;
