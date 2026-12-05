// Browser-only replacement for the original Django REST backend (api/views.py).
// The web demo runs with no server-side database: each call keeps the same URL,
// "action" field and response shape as the Django view it replaces, but stores
// the data in localStorage so the existing components work unchanged.
import WORDS from "./words";

const STORE_KEY = "kug-db";

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || { users: {} };
  } catch (e) {
    return { users: {} };
  }
}

function save(db) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}

function userRecord(db, name) {
  const key = name || "guest";
  if (!db.users[key]) {
    db.users[key] = {
      win: 0,
      loose: 0,
      keyword: "",
      keyboard: "",
      wordlist: "SOME STRING",
      custom: [],
    };
  }
  return db.users[key];
}

function field(data, name) {
  if (!data) return null;
  if (typeof data.get === "function") return data.get(name);
  return data[name];
}

export function randomWord() {
  return WORDS[Math.floor(Math.random() * WORDS.length)].toUpperCase();
}

function handle(url, data) {
  const action = field(data, "action");
  const email = field(data, "email") || field(data, "name");
  const db = load();
  const user = userRecord(db, email);
  let result = null;

  switch (url) {
    case "/api/user/create/":
      result = { username: email, win: user.win, loose: user.loose };
      break;
    case "/api/product/create/": {
      // Keep only new, non-repeated, five-letter alphabetic words.
      const words = String(field(data, "content") || "").split(/\s+/);
      for (const w of words) {
        const word = w.toLowerCase();
        if (word.length === 5 && /^[a-z]+$/.test(word) && !user.custom.includes(word)) {
          user.custom.push(word);
        }
      }
      result = "Okay";
      break;
    }
    case "/api/user/getword/":
      if (action === "ownword") {
        result = user.custom.length
          ? user.custom[Math.floor(Math.random() * user.custom.length)].toUpperCase()
          : "Please upload your own words";
      } else {
        result = randomWord();
      }
      break;
    case "/api/user/clear/":
      user.keyboard = "";
      user.wordlist = "";
      result = "The data was deleted";
      break;
    case "/api/user/getkey/":
      user.keyword = field(data, "valuee") || "";
      break;
    case "/api/user/sendkey/":
      result = user.keyword;
      break;
    case "/api/user/gethistory/":
      if (action === "gethistory") {
        user.keyboard = String(field(data, "value") || "");
      } else if (action === "getwordlist") {
        user.wordlist = String(field(data, "value") || "");
        result = user.wordlist;
      }
      break;
    case "/api/user/sendhistory/":
      result = { username: email, keyboard: user.keyboard, wordlist: user.wordlist };
      break;
    case "/api/user/cleardata/":
      user.custom = [];
      result = "Deleted your custom words";
      break;
    case "/api/user/getwin/":
      result = user.win;
      break;
    case "/api/user/getloose/":
      result = user.loose;
      break;
    case "/api/user/updatewin/":
      user.win = parseInt(field(data, "win"), 10) || user.win + 1;
      break;
    case "/api/user/updateloose/":
      user.loose = parseInt(field(data, "loose"), 10) || user.loose + 1;
      break;
    case "/api/user/count/":
      result = { username: email, win: user.win, loose: user.loose };
      break;
    default:
      return Promise.reject(new Error(`Unknown endpoint ${url}`));
  }
  save(db);
  return Promise.resolve({ data: result, status: 200 });
}

// Same call shape as axios({ method, url, data }).
export default function localApi({ url, data }) {
  return handle(url, data);
}
