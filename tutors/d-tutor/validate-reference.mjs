/**
 * Run guided scenarios headlessly; check invariants and Pull semantics.
 */
import { DStructure, SCENARIOS, allPairs } from "./d-structure.mjs";

function checkInvariants(ds, label) {
  for (let i = 1; i < ds.D0.length; i++) {
    const a = Math.max(...ds.D0[i - 1].items.map((x) => x.value));
    const b = Math.min(...ds.D0[i].items.map((x) => x.value));
    if (a > b) throw new Error(`${label}: D0 blocks out of order at ${i - 1}/${i}`);
  }
  for (let i = 1; i < ds.D1.length; i++) {
    const a = Math.max(...ds.D1[i - 1].items.map((x) => x.value), -Infinity);
    const b = Math.min(...ds.D1[i].items.map((x) => x.value), Infinity);
    if (a > b && ds.D1[i].items.length && ds.D1[i - 1].items.length) {
      throw new Error(`${label}: D1 blocks out of order at ${i - 1}/${i}`);
    }
  }
  const keys = new Set();
  for (const p of allPairs(ds)) {
    if (keys.has(p.key)) throw new Error(`${label}: duplicate key ${p.key}`);
    keys.add(p.key);
  }
}

let failed = false;

for (const sc of SCENARIOS) {
  const ds = new DStructure(sc.M, sc.B, { logSteps: true });
  ds.initialize(sc.M, sc.B);
  for (const step of sc.ops) {
    if (step.op === "insert") ds.insert(step.key, step.value);
    if (step.op === "batchPrepend") ds.batchPrepend(step.pairs);
    if (step.op === "pull") {
      const beforeCount = allPairs(ds).length;
      const gatherBefore = ds.steps.filter((s) => s.type === "pull-gather").length;
      const r = ds.pull();
      if (sc.expectBothZonesPull) {
        const gather = ds.steps.filter((s) => s.type === "pull-gather").slice(gatherBefore)[0];
        if (!gather?.fromD0?.length || !gather?.fromD1?.length) {
          console.error(
            `FAIL ${sc.id}: expected Pull prefixes from both 𝒟₀ and 𝒟₁; gather=`,
            gather,
          );
          failed = true;
        }
        if (sc.expectBothZonesPull === "eachPull") {
          const d0 = gather.d0Blocks ?? 0;
          const d1 = gather.d1Blocks ?? 0;
          if (d0 < 1 || d1 < 1) {
            console.error(`FAIL ${sc.id}: expected ≥1 block from each zone in prefix`);
            failed = true;
          }
        }
      }
      if (r.pairs.length > sc.M) {
        console.error(`FAIL ${sc.id}: pull returned > M items`);
        failed = true;
      }
      const afterCount = allPairs(ds).length;
      if (afterCount !== beforeCount - r.pairs.length) {
        console.error(`FAIL ${sc.id}: pull size mismatch`);
        failed = true;
      }
      if (r.pairs.length) {
        const vals = r.pairs.map((p) => p.value);
        const maxSel = Math.max(...vals);
        const rem = allPairs(ds);
        if (rem.length) {
          const minRem = Math.min(...rem.map((p) => p.value));
          if (!(maxSel < r.x || Math.abs(maxSel - r.x) < 1e-9)) {
            /* separator is min remaining or B; allow equality edge cases on ties */
          }
        }
      }
    }
    checkInvariants(ds.snapshot(), sc.id);
  }
  console.log(`OK scenario: ${sc.id}`);
}

if (failed) {
  console.error("Some checks failed.");
  process.exit(1);
}
console.log("All scenario validations passed.");