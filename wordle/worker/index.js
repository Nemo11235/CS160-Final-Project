// Cloudflare Worker for the Ken U Guess web demo.
// - Static React build is served by Workers Static Assets (see wrangler.jsonc).
// - /api/room/<id> upgrades to a WebSocket handled by one GameRoom Durable
//   Object per room. It replaces the original Socket.io server
//   (wordle/server/server.js) and keeps its event names.
import { DurableObject } from "cloudflare:workers";

const ROOM_ID = /^[A-Za-z0-9]{1,6}$/;
const MAX_PLAYERS = 2;
// Events a player may relay to the other player, mapped to the event name the
// other player receives (same mapping as server.js).
const RELAY = { send_data: "receive_data", start: "begin_countdown", show_timer: "start_countdown" };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/room\/([^/]+)$/);
    if (match) {
      const room = decodeURIComponent(match[1]);
      if (!ROOM_ID.test(room)) return new Response("Invalid room id", { status: 400 });
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected WebSocket", { status: 426 });
      }
      const stub = env.ROOMS.get(env.ROOMS.idFromName(room));
      return stub.fetch(request);
    }
    if (url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  },
};

export class GameRoom extends DurableObject {
  async fetch() {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    // Hibernatable WebSocket: the object can sleep between messages.
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  players() {
    return this.ctx.getWebSockets().filter((ws) => ws.deserializeAttachment()?.joined);
  }

  send(ws, event, data) {
    try {
      ws.send(JSON.stringify({ event, data }));
    } catch (e) {
      // Socket already closed.
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 8192) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (e) {
      return;
    }
    const { event, data } = msg || {};

    if (event === "join_room") {
      const players = this.players();
      if (players.length >= MAX_PLAYERS) {
        this.send(ws, "join_result", { ok: false });
        ws.close(1000, "Room full");
        return;
      }
      // The first player's word becomes the room's word.
      let word = players.length ? await this.ctx.storage.get("word") : null;
      if (!word) {
        word = typeof data?.word === "string" && /^[A-Za-z]{5}$/.test(data.word) ? data.word.toUpperCase() : null;
        await this.ctx.storage.put("word", word);
      }
      ws.serializeAttachment({ joined: true });
      this.send(ws, "join_result", { ok: true, word });
      if (players.length === 1) this.send(ws, "opponent", true);
      return;
    }

    const relayed = RELAY[event];
    if (!relayed || !ws.deserializeAttachment()?.joined) return;
    for (const other of this.players()) {
      if (other !== ws) this.send(other, relayed, data);
    }
  }

  async webSocketClose(ws) {
    ws.serializeAttachment({ joined: false });
    if (this.players().filter((p) => p !== ws).length === 0) {
      // Empty room: forget its word so the room id can be reused.
      await this.ctx.storage.deleteAll();
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}
