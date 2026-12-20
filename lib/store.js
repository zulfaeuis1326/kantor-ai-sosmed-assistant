import fs from "fs";
import path from "path";

const dir = path.join(process.cwd(), "data");
const file = (n) => path.join(dir, n + ".json");

export function read(name, fallback) {
  try { return JSON.parse(fs.readFileSync(file(name), "utf8")); } catch { return fallback; }
}
export function write(name, data) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file(name), JSON.stringify(data, null, 2));
}
