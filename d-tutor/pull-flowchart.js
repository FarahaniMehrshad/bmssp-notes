/**
 * SVG flowchart for Pull() — highlights active path from trace (guided scenarios).
 */
(function () {
  const W = 560;
  const CX = W / 2;
  const VIEW_H = 780;
  const DIAMOND = { halfW: 82, halfH: 40 };

  const NODES = [
    { id: "start", kind: "rect", x: CX - 70, y: 12, w: 140, h: 40, label: "Pull()" },
    {
      id: "d0",
      kind: "rect",
      x: CX - 158,
      y: 68,
      w: 316,
      h: 50,
      label: "Prefix 𝒟₀ blocks",
      sub: "until ≥ M items collected",
    },
    {
      id: "d1",
      kind: "rect",
      x: CX - 158,
      y: 134,
      w: 316,
      h: 50,
      label: "Prefix 𝒟₁ blocks",
      sub: "until ≥ M items collected",
    },
    { id: "pool", kind: "rect", x: CX - 158, y: 200, w: 316, h: 46, label: "Pool", sub: "S′₀ ∪ S′₁" },
    { id: "empty", kind: "diamond", x: CX, y: 268, label: "|pool| = 0?" },
    {
      id: "empty_ret",
      kind: "rect",
      x: CX + 118,
      y: 252,
      w: 168,
      h: 54,
      label: "Return ∅",
      sub: "x ← B",
    },
    { id: "leM", kind: "diamond", x: CX, y: 372, label: "|pool| ≤ M?" },
    {
      id: "take_all",
      kind: "rect",
      x: 24,
      y: 488,
      w: 198,
      h: 56,
      label: "S′ ← whole pool",
      sub: "no rank selection",
    },
    {
      id: "select_m",
      kind: "rect",
      x: W - 222,
      y: 488,
      w: 198,
      h: 56,
      label: "S′ ← M smallest",
      sub: "linear-time selection",
    },
    { id: "delete", kind: "rect", x: CX - 152, y: 580, w: 304, h: 48, label: "Delete all keys in S′ from 𝒟" },
    { id: "set_x", kind: "rect", x: CX - 152, y: 648, w: 304, h: 44, label: "x ← min(remaining) or B" },
    { id: "done", kind: "rect", x: CX - 92, y: 708, w: 184, h: 42, label: "Return S′, x" },
  ];

  const EDGES = [
    ["start", "d0", ""],
    ["d0", "d1", ""],
    ["d1", "pool", ""],
    ["pool", "empty", ""],
    ["empty", "empty_ret", "yes"],
    ["empty", "leM", "no"],
    ["leM", "take_all", "yes"],
    ["leM", "select_m", "no"],
    ["take_all", "delete", ""],
    ["select_m", "delete", ""],
    ["delete", "set_x", ""],
    ["set_x", "done", ""],
  ];

  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  }

  function rectBox(n) {
    return {
      left: n.x,
      top: n.y,
      right: n.x + n.w,
      bottom: n.y + n.h,
      cx: n.x + n.w / 2,
      cy: n.y + n.h / 2,
    };
  }

  function diamondBox(n) {
    const { halfW, halfH } = DIAMOND;
    return {
      cx: n.x,
      top: n.y,
      bottom: n.y + halfH * 2,
      right: n.x + halfW,
      left: n.x - halfW,
      midY: n.y + halfH,
    };
  }

  function nodeSvg(n, metric, state) {
    const cls = state ? `flow-node ${state}` : "flow-node";
    let body = "";
    if (n.kind === "diamond") {
      const { cx, top, halfW, halfH } = { cx: n.x, top: n.y, ...DIAMOND };
      body += `<polygon class="${cls}" data-id="${n.id}" points="${cx},${top} ${cx + halfW},${top + halfH} ${cx},${top + halfH * 2} ${cx - halfW},${top + halfH}" />`;
      body += `<text class="flow-label" text-anchor="middle" x="${cx}" y="${top + halfH + 4}">${esc(n.label)}</text>`;
      if (metric) {
        body += `<text class="flow-metric" text-anchor="middle" x="${cx}" y="${top + halfH + 20}">${esc(metric)}</text>`;
      }
    } else {
      body += `<rect class="${cls}" data-id="${n.id}" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" />`;
      body += `<text class="flow-label" text-anchor="middle" x="${n.x + n.w / 2}" y="${n.y + 22}">${esc(n.label)}</text>`;
      if (n.sub) {
        body += `<text class="flow-sublabel" text-anchor="middle" x="${n.x + n.w / 2}" y="${n.y + 40}">${esc(n.sub)}</text>`;
      }
      if (metric) {
        body += `<text class="flow-metric" text-anchor="middle" x="${n.x + n.w / 2}" y="${n.y + n.h - 10}">${esc(metric)}</text>`;
      }
    }
    return body;
  }

  /** Routed paths (elbows) so connectors stay visible between decisions. */
  function edgePath(from, to) {
    const nf = NODES.find((x) => x.id === from);
    const nt = NODES.find((x) => x.id === to);
    if (from === "empty" && to === "empty_ret") {
      const d = diamondBox(nf);
      const t = rectBox(nt);
      const bendX = d.right + 36;
      return `M ${d.right} ${d.midY} H ${bendX} V ${t.cy} H ${t.left}`;
    }
    if (from === "empty" && to === "leM") {
      const d1 = diamondBox(nf);
      const d2 = diamondBox(nt);
      const gap = d2.top - d1.bottom;
      const mid = d1.bottom + gap / 2;
      return `M ${d1.cx} ${d1.bottom} V ${mid} V ${d2.top}`;
    }
    if (from === "leM" && to === "take_all") {
      const d = diamondBox(nf);
      const t = rectBox(nt);
      const y = d.bottom + 28;
      return `M ${d.left + 18} ${d.bottom} V ${y} H ${t.cx} V ${t.top}`;
    }
    if (from === "leM" && to === "select_m") {
      const d = diamondBox(nf);
      const t = rectBox(nt);
      const y = d.bottom + 28;
      return `M ${d.right - 18} ${d.bottom} V ${y} H ${t.cx} V ${t.top}`;
    }
    if ((from === "take_all" || from === "select_m") && to === "delete") {
      const f = rectBox(nf);
      const t = rectBox(nt);
      const mergeY = f.bottom + 24;
      return `M ${f.cx} ${f.bottom} V ${mergeY} H ${t.cx} V ${t.top}`;
    }
    if (nf.kind === "diamond") {
      const d = diamondBox(nf);
      const t = nt.kind === "diamond" ? diamondBox(nt) : rectBox(nt);
      const x2 = nt.kind === "diamond" ? t.cx : t.cx;
      const y2 = nt.kind === "diamond" ? t.top : t.top;
      return `M ${d.cx} ${d.bottom} V ${y2 - 8} V ${y2}`;
    }
    const f = rectBox(nf);
    const t = nt.kind === "diamond" ? diamondBox(nt) : rectBox(nt);
    const x2 = nt.kind === "diamond" ? t.cx : t.cx;
    const y2 = nt.kind === "diamond" ? t.top : t.top;
    return `M ${f.cx} ${f.bottom} V ${(f.bottom + y2) / 2} V ${y2}`;
  }

  function edgeLabelPos(from, to, label) {
    const nf = NODES.find((x) => x.id === from);
    if (from === "empty" && to === "empty_ret") {
      const d = diamondBox(nf);
      return { x: d.right + 44, y: d.midY - 6, text: label };
    }
    if (from === "empty" && to === "leM") {
      const d = diamondBox(nf);
      const d2 = diamondBox(NODES.find((x) => x.id === to));
      return { x: d.cx + 14, y: (d.bottom + d2.top) / 2, text: label };
    }
    if (from === "leM" && to === "take_all") {
      const d = diamondBox(nf);
      return { x: d.cx - 52, y: d.bottom + 20, text: label };
    }
    if (from === "leM" && to === "select_m") {
      const d = diamondBox(nf);
      return { x: d.cx + 40, y: d.bottom + 20, text: label };
    }
    return null;
  }

  function edgeSvg(from, to, label, state) {
    const cls = state ? `flow-edge ${state}` : "flow-edge";
    const d = edgePath(from, to);
    let out = `<path class="${cls}" d="${d}" fill="none" />`;
    const lp = label ? edgeLabelPos(from, to, label) : null;
    if (lp) {
      out += `<text class="flow-edge-label" x="${lp.x}" y="${lp.y}">${esc(lp.text)}</text>`;
    }
    return out;
  }

  function pathForTrace(trace) {
    if (!trace || !trace.gather) return [];
    const g = trace.gather;
    const poolLen = (g.pool && g.pool.length) || g.poolSize || 0;
    if (trace.mode === "empty" || poolLen === 0) {
      return ["start", "d0", "d1", "pool", "empty", "empty_ret"];
    }
    const path = ["start", "d0", "d1", "pool", "empty", "leM"];
    const mode = g.mode || trace.mode;
    path.push(mode === "all" ? "take_all" : "select_m");
    path.push("delete", "set_x", "done");
    return path;
  }

  function shortMetrics(trace, M) {
    if (!trace || !trace.gather) return {};
    const g = trace.gather;
    return {
      d0: `${g.d0Blocks ?? 0} 𝒟₀ block(s), ${(g.fromD0 || []).length} item(s)`,
      d1: `${g.d1Blocks ?? 0} 𝒟₁ block(s), ${(g.fromD1 || []).length} item(s)`,
      pool: `|pool| = ${(g.pool || []).length}`,
      leM: g.mode === "all" ? "yes" : `no (M=${M})`,
      take_all: g.mode === "all" ? `|S′| = ${(trace.selected || []).length}` : "",
      select_m: g.mode === "selectM" ? `|S′| = ${M}` : "",
      delete: `${(trace.selected || []).length} removed`,
      set_x: `x = ${trace.x}`,
      done: `${(trace.remaining || []).length} left in 𝒟`,
    };
  }

  function renderTraceDetail(trace, M) {
    if (!trace || !trace.gather) {
      return `<p class="hint" style="margin:0">No Pull trace at this step.</p>`;
    }
    const g = trace.gather;
    const fmt = (arr) => (arr.length ? arr.map((p) => `${p.key}:${p.value}`).join(", ") : "∅");
    const branch =
      trace.mode === "empty"
        ? "Empty pool branch"
        : g.mode === "all"
          ? "Branch: |pool| ≤ M (take all)"
          : `Branch: |pool| > M (M=${M} smallest)`;
    const both =
      (g.fromD0 || []).length > 0 && (g.fromD1 || []).length > 0
        ? `<p class="hint" style="margin:0 0 0.5rem;color:var(--ok)">✓ Prefix pool uses both <strong>𝒟₀</strong> (${(g.fromD0 || []).length} items) and <strong>𝒟₁</strong> (${(g.fromD1 || []).length} items).</p>`
        : (g.fromD0 || []).length > 0
          ? `<p class="hint" style="margin:0 0 0.5rem">Prefix pool from <strong>𝒟₀</strong> only this Pull.</p>`
          : "";
    return `
      ${both}
      <p class="pull-trace-branch"><strong>${esc(branch)}</strong></p>
      <dl class="pull-trace-dl">
        <dt>S′₀</dt><dd>${esc(fmt(g.fromD0 || []))}</dd>
        <dt>S′₁</dt><dd>${esc(fmt(g.fromD1 || []))}</dd>
        <dt>Pool</dt><dd>${esc(fmt(g.pool || []))}</dd>
        <dt>S′ pulled</dt><dd>${esc(fmt(trace.selected || []))}</dd>
        <dt>x</dt><dd><code>${esc(String(trace.x))}</code></dd>
        <dt>Remaining in 𝒟</dt><dd>${esc(fmt(trace.remaining || []))}</dd>
      </dl>`;
  }

  function buildCaption(trace, stepMeta) {
    if (!stepMeta) return "";
    if (!stepMeta.op) {
      return "Reset — Pull has not run yet. Use Next step until a Pull() operation.";
    }
    if (stepMeta.op.op !== "pull") {
      if (!trace) {
        return `Step ${stepMeta.index}/${stepMeta.total} (${stepMeta.op.op}) — Pull() has not run yet in this replay.`;
      }
      return `Step ${stepMeta.index}/${stepMeta.total}: ${stepMeta.op.op} — highlighted path is the most recent Pull in this replay.`;
    }
    if (!trace) return "Pull step — no trace.";
    const g = trace.gather;
    if (g.mode === "empty") return "Pull on empty pool → ∅, x = B.";
    const branch =
      g.mode === "all"
        ? "Took entire pool (|pool| ≤ M)."
        : `Selected M=${stepMeta.M} smallest by value (partial selection, not global sort).`;
    return `Pull trace after step ${stepMeta.index}: ${branch}`;
  }

  function extractLastPullTrace(ds) {
    let gather = null;
    let pull = null;
    for (const s of ds.steps) {
      if (s.type === "pull-gather") gather = s;
      if (s.type === "pull") pull = s;
    }
    if (!gather && !pull) return null;
    return {
      gather: gather || {},
      selected: pull?.selected || [],
      x: pull?.x,
      remaining: pull?.remaining || [],
      mode: pull?.mode || gather?.mode,
    };
  }

  function renderPullFlowchart(containerId, captionId, ds, stepMeta, detailId = "guide-pull-detail") {
    const root = document.getElementById(containerId);
    const cap = document.getElementById(captionId);
    const detail = document.getElementById(detailId);
    if (!root) return;
    const M = ds?.M ?? stepMeta?.M ?? "?";
    const trace = extractLastPullTrace(ds);
    const path = pathForTrace(trace);
    const pathSet = new Set(path);
    const metrics = shortMetrics(trace, M);

    let svg = `<svg class="pull-flow-svg" viewBox="0 0 ${W} ${VIEW_H}" overflow="visible" role="img" aria-label="Pull algorithm flowchart">`;
    for (const [f, t, lbl] of EDGES) {
      const onPath =
        pathSet.has(f) && pathSet.has(t) && path.indexOf(f) >= 0 && path.indexOf(t) === path.indexOf(f) + 1;
      svg += edgeSvg(f, t, lbl, onPath ? "active" : "");
    }
    for (const n of NODES) {
      svg += nodeSvg(n, metrics[n.id], pathSet.has(n.id) ? "active" : "");
    }
    svg += "</svg>";
    root.innerHTML = svg;
    if (detail) detail.innerHTML = renderTraceDetail(trace, M);
    if (cap) cap.textContent = buildCaption(trace, stepMeta);
  }

  globalThis.__dTutorPullFlow = {
    renderPullFlowchart,
    extractLastPullTrace,
  };
})();