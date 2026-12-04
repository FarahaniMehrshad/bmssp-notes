/**
 * Regenerate d-structure.browser.js from d-structure.mjs (strip exports, attach global).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(dir, "..");
let s = fs.readFileSync(path.join(root, "d-structure.mjs"), "utf8");
s = s.replace(/^export /gm, "");
s += "\nglobalThis.__dTutorDS = { DStructure, SCENARIOS, allPairs };\n";
fs.writeFileSync(path.join(root, "d-structure.browser.js"), s);
console.log("Wrote d-structure.browser.js");