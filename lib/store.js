// Tiny JSON file store: everything you enter is saved to data/state.json next to the app.
import fs from "node:fs";
import path from "node:path";
import { APP_DIR } from "./paths.js";

const DIR = path.join(APP_DIR, "data");
const FILE = path.join(DIR, "state.json");

export function readState() {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return {}; }
}
export function writeState(obj) {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, FILE); // atomic, so a crash never leaves half a file
}
