/**
 * Lemma 3.3 block structure (D₀ batch prepends, D₁ inserts) — reference for tutor + tests.
 */

function clonePairs(pairs) {
  return pairs.map((p) => ({ key: p.key, value: p.value }));
}

function comparePair(a, b) {
  if (a.value !== b.value) return a.value - b.value;
  return String(a.key).localeCompare(String(b.key));
}

/** O(n) expected — median rank on a scratch copy (Lemma 3.3 / Blum et al. style). */
function quickselectRank(scratch, k) {
  let lo = 0;
  let hi = scratch.length - 1;
  while (lo < hi) {
    const pivot = scratch[hi];
    let i = lo;
    for (let j = lo; j < hi; j++) {
      if (comparePair(scratch[j], pivot) < 0) {
        [scratch[i], scratch[j]] = [scratch[j], scratch[i]];
        i++;
      }
    }
    [scratch[i], scratch[hi]] = [scratch[hi], scratch[i]];
    if (k === i) return scratch[k];
    if (k < i) hi = i - 1;
    else lo = i + 1;
  }
  return scratch[lo];
}

/**
 * Lemma 3.3 Split: O(|items|) rank selection, then stable partition into the
 * leftSize smallest keys (by value) in original list order; rest go right.
 * Every value in left ≤ every value in right; neither side is sorted internally.
 */
function splitBlockByMedian(items, M) {
  const n = items.length;
  const cap = Math.ceil(M / 2);
  const leftSize = Math.min(cap, n - cap);
  const threshold = quickselectRank(items.slice(), leftSize - 1);
  const left = [];
  const right = [];
  const equal = [];
  for (const x of items) {
    const c = comparePair(x, threshold);
    if (c < 0) left.push(x);
    else if (c === 0) equal.push(x);
    else right.push(x);
  }
  let need = leftSize - left.length;
  for (const x of equal) {
    if (need > 0) {
      left.push(x);
      need--;
    } else right.push(x);
  }
  return [left, right];
}

/** M smallest pairs from pool without sorting the whole pool (linear-time rank selection). */
function selectSmallestM(pool, M) {
  if (pool.length <= M) return pool.slice();
  const bound = quickselectRank(pool.slice(), M - 1);
  const small = [];
  const equal = [];
  for (const x of pool) {
    const c = comparePair(x, bound);
    if (c < 0) small.push(x);
    else if (c === 0) equal.push(x);
  }
  const out = small.slice();
  for (const x of equal) {
    if (out.length >= M) break;
    out.push(x);
  }
  if (out.length < M) {
    const greater = pool.filter((x) => comparePair(x, bound) > 0);
    while (out.length < M && greater.length) {
      let best = 0;
      for (let i = 1; i < greater.length; i++) {
        if (comparePair(greater[i], greater[best]) < 0) best = i;
      }
      out.push(greater.splice(best, 1)[0]);
    }
  }
  return out;
}

function blockMax(items) {
  if (!items.length) return -Infinity;
  return Math.max(...items.map((x) => x.value));
}

function blockMin(items) {
  if (!items.length) return Infinity;
  return Math.min(...items.map((x) => x.value));
}

function globalMin(ds) {
  let m = Infinity;
  for (const b of ds.D0) m = Math.min(m, blockMin(b.items));
  for (const b of ds.D1) m = Math.min(m, blockMin(b.items));
  return m === Infinity ? null : m;
}

function allPairs(ds) {
  const out = [];
  for (const b of ds.D0) out.push(...b.items);
  for (const b of ds.D1) out.push(...b.items);
  return out;
}

class DStructure {
  constructor(M, B, opts = {}) {
    this.logSteps = opts.logSteps ?? false;
    this.steps = [];
    this._reset(M, B);
  }

  _reset(M, B) {
    this.M = M;
    this.B = B;
    this.D0 = [];
    this.D1 = [{ items: [], upperBound: B }];
    this.keyIndex = new Map();
    if (this.logSteps) this.steps.push({ type: "init", M, B });
  }

  initialize(M, B) {
    this.steps = [];
    this.logSteps = true;
    this._reset(M, B);
    return this.snapshot();
  }

  snapshot() {
    return {
      M: this.M,
      B: this.B,
      D0: this.D0.map((b) => ({ items: clonePairs(b.items), upperBound: b.upperBound })),
      D1: this.D1.map((b) => ({ items: clonePairs(b.items), upperBound: b.upperBound })),
    };
  }

  _rebuildKeyIndex() {
    this.keyIndex.clear();
    this.D0.forEach((b, bi) => b.items.forEach((p) => this._registerKey(p.key, 0, bi, p.value)));
    this.D1.forEach((b, bi) => b.items.forEach((p) => this._registerKey(p.key, 1, bi, p.value)));
  }

  _registerKey(key, zone, blockIdx, value) {
    this.keyIndex.set(key, { zone, blockIdx, value });
  }

  _locateD1Block(value) {
    for (let i = 0; i < this.D1.length; i++) {
      if (value <= this.D1[i].upperBound) return i;
    }
    return this.D1.length - 1;
  }

  _deleteKey(key) {
    const rec = this.keyIndex.get(key);
    if (!rec) return false;
    const seq = rec.zone === 0 ? this.D0 : this.D1;
    const block = seq[rec.blockIdx];
    if (block) {
      block.items = block.items.filter((x) => x.key !== key);
    }
    this.keyIndex.delete(key);
    if (rec.zone === 0) this.D0 = this.D0.filter((b) => b.items.length);
    if (rec.zone === 1) {
      this.D1 = this.D1.filter((b) => b.items.length || this.D1.length === 1);
      if (!this.D1.length) this.D1 = [{ items: [], upperBound: this.B }];
    }
    this._rebuildKeyIndex();
    return true;
  }

  _recomputeD1Bounds() {
    for (let i = 0; i < this.D1.length; i++) {
      if (this.D1[i].items.length) this.D1[i].upperBound = blockMax(this.D1[i].items);
      else if (i < this.D1.length - 1) this.D1[i].upperBound = blockMin(this.D1[i + 1].items);
    }
    this.D1[this.D1.length - 1].upperBound = this.B;
  }

  _splitD1Block(blockIdx) {
    const block = this.D1[blockIdx];
    const [left, right] = splitBlockByMedian(block.items, this.M);
    const newLeft = { items: left, upperBound: left.length ? blockMax(left) : block.upperBound };
    const newRight = { items: right, upperBound: blockIdx === this.D1.length - 1 ? this.B : block.upperBound };
    this.D1.splice(blockIdx, 1, newLeft, newRight);
    this._recomputeD1Bounds();
    this._rebuildKeyIndex();
    if (this.logSteps) {
      this.steps.push({
        type: "split",
        zone: 1,
        atBlock: blockIdx,
        left: clonePairs(left),
        right: clonePairs(right),
        note: "median partition in list order (< median vs rest); no full sort of either block",
      });
    }
  }

  insert(key, value) {
    const prev = this.keyIndex.get(key);
    if (prev && value >= prev.value) {
      if (this.logSteps) this.steps.push({ type: "insert-skip", key, value });
      return this.snapshot();
    }
    if (prev) this._deleteKey(key);

    const blockIdx = this._locateD1Block(value);
    const block = this.D1[blockIdx];
    block.items.push({ key, value });
    this._rebuildKeyIndex();
    if (this.logSteps) {
      this.steps.push({
        type: "insert",
        key,
        value,
        zone: 1,
        blockIdx,
        detail: "BST on block upper bounds → append to linked list (no full sort)",
      });
    }
    if (block.items.length > this.M) this._splitD1Block(blockIdx);
    else this._recomputeD1Bounds();
    return this.snapshot();
  }

  batchPrepend(pairs) {
    const minCur = globalMin(this);
    const merged = new Map();
    for (const p of pairs) {
      if (minCur !== null && p.value >= minCur) {
        throw new Error(`BatchPrepend requires every value < ${minCur}, got ${p.value} for ${p.key}`);
      }
      const prev = merged.get(p.key);
      if (prev === undefined || p.value < prev) merged.set(p.key, p.value);
    }
    const uniq = [...merged.entries()].map(([key, value]) => ({ key, value }));
    const created = [];
    if (uniq.length <= this.M) {
      created.push({ items: uniq, upperBound: blockMax(uniq) });
    } else {
      let rest = [...uniq];
      while (rest.length) {
        if (rest.length <= this.M) {
          created.push({ items: rest, upperBound: blockMax(rest) });
          break;
        }
        const [left, right] = splitBlockByMedian(rest, this.M);
        created.push({ items: left, upperBound: blockMax(left) });
        rest = right;
      }
    }
    this.D0 = created.concat(this.D0);
    this._rebuildKeyIndex();
    if (this.logSteps) {
      this.steps.push({
        type: "batchPrepend",
        count: uniq.length,
        blocksCreated: created.length,
        note: "all values strictly below current min → prepended to D₀",
      });
    }
    return this.snapshot();
  }

  _collectPrefix(seq) {
    const collected = [];
    const blocksUsed = [];
    for (let i = 0; i < seq.length; i++) {
      blocksUsed.push(i);
      collected.push(...seq[i].items);
      if (collected.length >= this.M) break;
    }
    return { collected: clonePairs(collected), blocksUsed };
  }

  pull() {
    const g0 = this._collectPrefix(this.D0);
    const g1 = this._collectPrefix(this.D1);
    const pool = [...g0.collected, ...g1.collected];
    const mode = pool.length <= this.M ? "all" : "selectM";
    if (this.logSteps) {
      this.steps.push({
        type: "pull-gather",
        d0Blocks: g0.blocksUsed.length,
        d1Blocks: g1.blocksUsed.length,
        poolSize: pool.length,
        fromD0: clonePairs(g0.collected),
        fromD1: clonePairs(g1.collected),
        pool: clonePairs(pool),
        mode,
        detail: "prefix of blocks from D₀, then D₁ (not whole structure)",
      });
    }
    if (!pool.length) {
      if (this.logSteps) {
        this.steps.push({ type: "pull", selected: [], x: this.B, mode: "empty", remaining: [] });
      }
      return {
        keys: [],
        pairs: [],
        x: this.B,
        trace: { gather: { fromD0: [], fromD1: [], pool: [], mode: "empty" }, selected: [], x: this.B, remaining: [] },
        snapshot: this.snapshot(),
      };
    }
    let selected;
    if (pool.length <= this.M) {
      selected = pool;
    } else {
      selected = selectSmallestM(pool, this.M);
    }
    for (const p of selected) this._deleteKey(p.key);
    this._rebuildKeyIndex();
    const rem = allPairs(this);
    const x = rem.length ? Math.min(...rem.map((p) => p.value)) : this.B;
    const trace = {
      gather: {
        d0Blocks: g0.blocksUsed.length,
        d1Blocks: g1.blocksUsed.length,
        fromD0: clonePairs(g0.collected),
        fromD1: clonePairs(g1.collected),
        pool: clonePairs(pool),
        mode,
      },
      selected: clonePairs(selected),
      x,
      remaining: clonePairs(rem),
    };
    if (this.logSteps) {
      this.steps.push({
        type: "pull",
        selected: clonePairs(selected),
        x,
        mode,
        remaining: clonePairs(rem),
      });
    }
    return { keys: selected.map((p) => p.key), pairs: selected, x, trace, snapshot: this.snapshot() };
  }

  runScenario(scenario) {
    this.initialize(scenario.M, scenario.B);
    const results = [];
    for (const step of scenario.ops) {
      if (step.op === "insert") {
        this.insert(step.key, step.value);
        results.push({ op: step.op, snapshot: this.snapshot() });
      } else if (step.op === "batchPrepend") {
        this.batchPrepend(step.pairs);
        results.push({ op: step.op, snapshot: this.snapshot() });
      } else if (step.op === "pull") {
        const r = this.pull();
        results.push({ op: step.op, pull: r, snapshot: this.snapshot() });
      }
    }
    return { steps: [...this.steps], results };
  }
}

const SCENARIOS = [
  {
    id: "intro",
    name: "Intro: inserts only (D₁)",
    M: 4,
    B: 100,
    ops: [
      { op: "insert", key: "p1", value: 12 },
      { op: "insert", key: "p2", value: 8 },
      { op: "insert", key: "p3", value: 15 },
      { op: "insert", key: "p4", value: 11 },
      { op: "insert", key: "p5", value: 9 },
    ],
  },
  {
    id: "split",
    name: "Block split in D₁ (M=3)",
    M: 3,
    B: 50,
    ops: [
      { op: "insert", key: "a", value: 10 },
      { op: "insert", key: "b", value: 20 },
      { op: "insert", key: "c", value: 30 },
      { op: "insert", key: "d", value: 25 },
    ],
  },
  {
    id: "pull",
    name: "Pull smallest M=4 from prefixes",
    M: 4,
    B: 80,
    ops: [
      { op: "insert", key: "v1", value: 40 },
      { op: "insert", key: "v2", value: 10 },
      { op: "insert", key: "v3", value: 25 },
      { op: "insert", key: "v4", value: 15 },
      { op: "insert", key: "v5", value: 35 },
      { op: "pull" },
    ],
  },
  {
    id: "prepend",
    name: "BatchPrepend then Pull",
    M: 3,
    B: 60,
    ops: [
      { op: "insert", key: "x", value: 30 },
      { op: "insert", key: "y", value: 45 },
      { op: "batchPrepend", pairs: [
          { key: "u1", value: 5 },
          { key: "u2", value: 8 },
          { key: "u3", value: 12 },
        ] },
      { op: "pull" },
    ],
  },
  {
    id: "bmssp-sketch",
    name: "BMSSP-style: Pull → insert relaxations → BatchPrepend",
    M: 3,
    B: 99,
    ops: [
      { op: "insert", key: "pivot-a", value: 20 },
      { op: "insert", key: "pivot-b", value: 22 },
      { op: "pull" },
      { op: "insert", key: "out-1", value: 28 },
      { op: "insert", key: "out-2", value: 35 },
      { op: "batchPrepend", pairs: [{ key: "pivot-a", value: 18 }, { key: "src", value: 17 }] },
      { op: "pull" },
    ],
  },
  {
    id: "d0-multi-block",
    name: "𝒟₀: large prepend splits into blocks (M=3)",
    M: 3,
    B: 120,
    expectBothZonesPull: false,
    ops: [
      { op: "insert", key: "anchor", value: 55 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "p1", value: 12 },
          { key: "p2", value: 18 },
          { key: "p3", value: 22 },
          { key: "p4", value: 26 },
          { key: "p5", value: 28 },
          { key: "p6", value: 30 },
          { key: "p7", value: 32 },
        ],
      },
      { op: "insert", key: "big", value: 50 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "q1", value: 5 },
          { key: "q2", value: 7 },
          { key: "q3", value: 9 },
        ],
      },
      { op: "pull" },
    ],
  },
  {
    id: "d0-d1-full-prefix",
    name: "𝒟₀ + 𝒟₁ both fill Pull prefixes (M=4)",
    M: 4,
    B: 200,
    expectBothZonesPull: true,
    ops: [
      { op: "insert", key: "i1", value: 90 },
      { op: "insert", key: "i2", value: 85 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "b1", value: 20 },
          { key: "b2", value: 25 },
          { key: "b3", value: 30 },
        ],
      },
      { op: "insert", key: "i3", value: 75 },
      { op: "insert", key: "i4", value: 88 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "a1", value: 10 },
          { key: "a2", value: 12 },
          { key: "a3", value: 14 },
          { key: "a4", value: 16 },
        ],
      },
      { op: "insert", key: "i5", value: 82 },
      { op: "insert", key: "i6", value: 78 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "z1", value: 5 },
          { key: "z2", value: 7 },
          { key: "z3", value: 8 },
          { key: "z4", value: 9 },
        ],
      },
      { op: "pull" },
    ],
  },
  {
    id: "d0-three-waves",
    name: "𝒟₀: three BatchPrepend waves + busy 𝒟₁",
    M: 4,
    B: 180,
    expectBothZonesPull: true,
    ops: [
      { op: "insert", key: "s1", value: 70 },
      { op: "insert", key: "s2", value: 82 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "w1a", value: 30 },
          { key: "w1b", value: 32 },
        ],
      },
      { op: "insert", key: "s3", value: 65 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "w2a", value: 18 },
          { key: "w2b", value: 22 },
          { key: "w2c", value: 24 },
        ],
      },
      { op: "insert", key: "s4", value: 88 },
      { op: "insert", key: "s5", value: 76 },
      { op: "insert", key: "s6", value: 91 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "w3a", value: 8 },
          { key: "w3b", value: 11 },
          { key: "w3c", value: 12 },
          { key: "w3d", value: 14 },
          { key: "w3e", value: 15 },
        ],
      },
      { op: "pull" },
    ],
  },
  {
    id: "d0-double-pull",
    name: "𝒟₀: two Pulls with prepends between",
    M: 3,
    B: 100,
    expectBothZonesPull: "eachPull",
    ops: [
      { op: "insert", key: "base", value: 40 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "r1", value: 10 },
          { key: "r2", value: 14 },
          { key: "r3", value: 16 },
          { key: "r4", value: 18 },
        ],
      },
      { op: "insert", key: "mid", value: 35 },
      { op: "pull" },
      {
        op: "batchPrepend",
        pairs: [
          { key: "t1", value: 6 },
          { key: "t2", value: 8 },
        ],
      },
      { op: "insert", key: "late", value: 32 },
      { op: "insert", key: "later", value: 38 },
      { op: "pull" },
    ],
  },
  {
    id: "d0-mixed-chaos",
    name: "𝒟₀ drill: alternating prepend / insert / pull",
    M: 4,
    B: 250,
    expectBothZonesPull: true,
    ops: [
      { op: "insert", key: "x1", value: 100 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "c1", value: 40 },
          { key: "c2", value: 42 },
          { key: "c3", value: 44 },
          { key: "c4", value: 46 },
        ],
      },
      { op: "insert", key: "x2", value: 95 },
      { op: "insert", key: "x3", value: 88 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "c5", value: 20 },
          { key: "c6", value: 22 },
          { key: "c7", value: 24 },
          { key: "c8", value: 26 },
          { key: "c9", value: 28 },
        ],
      },
      { op: "insert", key: "x4", value: 92 },
      {
        op: "batchPrepend",
        pairs: [
          { key: "c10", value: 10 },
          { key: "c11", value: 12 },
          { key: "c12", value: 14 },
        ],
      },
      { op: "insert", key: "x5", value: 86 },
      { op: "insert", key: "x6", value: 98 },
      { op: "pull" },
      {
        op: "batchPrepend",
        pairs: [
          { key: "c13", value: 5 },
          { key: "c14", value: 7 },
        ],
      },
      { op: "pull" },
    ],
  },
];
globalThis.__dTutorDS = { DStructure, SCENARIOS, allPairs };
