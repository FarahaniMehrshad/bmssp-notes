/**
 * Cross-check in-browser algorithms vs independent Node reference implementation.
 */
import { chromium } from "playwright";
import { fileURLToPath } from "url";
import path from "path";

const INF = 1e15;
const dir = path.dirname(fileURLToPath(import.meta.url));
const url = "file:///" + path.join(dir, "index.html").replace(/\\/g, "/");

function refRun(example) {
  const d = {};
  for (const n of example.nodes) d[n.id] = INF;
  for (const s of example.S) d[s] = example.initialD?.[s] ?? 0;
  let W = new Set(example.S);
  let Wprev = new Set(example.S);
  for (let i = 1; i <= example.k; i++) {
    const Wi = new Set();
    for (const e of example.edges) {
      if (!Wprev.has(e.u)) continue;
      const nd = d[e.u] + e.w;
      if (nd <= d[e.v]) {
        if (nd < d[e.v]) d[e.v] = nd;
        if (nd < INF) Wi.add(e.v);
      }
    }
    for (const v of Wi) W.add(v);
    Wprev = Wi;
    if (Wi.size === 0) break;
  }
  const wSet = W;
  const F = example.edges.filter(
    (e) =>
      wSet.has(e.u) &&
      wSet.has(e.v) &&
      Math.abs(d[e.v] - (d[e.u] + e.w)) < 1e-9 &&
      d[e.v] < INF
  );
  const children = {};
  for (const n of example.nodes) children[n.id] = [];
  for (const e of F) children[e.u].push(e.v);
  function treeSize(root) {
    const st = [root];
    const seen = new Set();
    let c = 0;
    while (st.length) {
      const v = st.pop();
      if (seen.has(v) || !wSet.has(v)) continue;
      seen.add(v);
      c++;
      st.push(...(children[v] || []));
    }
    return c;
  }
  const P = example.S.filter((s) => treeSize(s) >= example.k);
  return {
    W: [...W].sort(),
    F: F.map((e) => `${e.u}→${e.v}`).sort(),
    P: [...P].sort(),
    d: Object.fromEntries(
      Object.entries(d).filter(([, v]) => v < INF).sort()
    )
  };
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(url);

const examples = await page.evaluate(() => globalThis.__forestTutor.EXAMPLES);
let failed = false;

for (const ex of examples) {
  const browserSol = await page.evaluate((id) => {
    const ex = globalThis.__forestTutor.EXAMPLES.find((x) => x.id === id);
    const sol = globalThis.__forestTutor.canonicalSolution(ex);
    return {
      W: sol.W.sort(),
      F: sol.F.map((e) => `${e.u}→${e.v}`).sort(),
      P: sol.P.sort(),
      d: Object.fromEntries(
        Object.entries(sol.dHat)
          .filter(([, v]) => v < INF)
          .sort()
      )
    };
  }, ex.id);
  const ref = refRun(ex);
  const same =
    JSON.stringify(browserSol.W) === JSON.stringify(ref.W) &&
    JSON.stringify(browserSol.F) === JSON.stringify(ref.F) &&
    JSON.stringify(browserSol.P) === JSON.stringify(ref.P) &&
    JSON.stringify(browserSol.d) === JSON.stringify(ref.d);
  if (!same) {
    failed = true;
    console.error(`Mismatch: ${ex.id}`);
    console.error(" browser", browserSol);
    console.error(" ref", ref);
  }
}

await browser.close();
if (failed) process.exit(1);
console.log(`OK: ${examples.length} examples match reference implementation`);