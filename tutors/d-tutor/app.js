(function () {
  const dsLib = globalThis.__dTutorDS;
  if (!dsLib) {
    const el = document.getElementById("boot-error");
    if (el) {
      el.textContent = "Could not load d-structure.browser.js — playground and scenarios are disabled.";
      el.style.display = "block";
    }
    return;
  }
  const { DStructure, SCENARIOS } = dsLib;

  let playDs = new DStructure(4, 100, { logSteps: true });
  let guideDs = null;
  let guideScenario = null;
  let guideOpIdx = 0;
  let highlight = { zone: null, blockIdx: null, pulled: new Set() };

  function formatStep(s) {
    switch (s.type) {
      case "init":
        return `<div class="entry"><strong>Initialize</strong>(M=${s.M}, B=${s.B}) — one empty block in 𝒟₁ with upper bound B.</div>`;
      case "insert":
        return `<div class="entry"><strong>Insert</strong> ${s.key}=${s.value} → block ${s.blockIdx} of 𝒟₁. ${s.detail || ""}</div>`;
      case "insert-skip":
        return `<div class="entry">Skip insert ${s.key}=${s.value} (existing pair is better).</div>`;
      case "split":
        return `<div class="entry"><strong>Split</strong> 𝒟₁ block ${s.atBlock}: left ${s.left.length} / right ${s.right.length} items. ${s.note || ""}</div>`;
      case "batchPrepend":
        return `<div class="entry"><strong>BatchPrepend</strong> ${s.count} pairs → ${s.blocksCreated} new block(s) at front of 𝒟₀.</div>`;
      case "pull-gather":
        return `<div class="entry"><strong>Pull gather</strong> — used ${s.d0Blocks} 𝒟₀ block(s), ${s.d1Blocks} 𝒟₁ block(s); |pool|=${s.poolSize}.</div>`;
      case "pull":
        return `<div class="entry"><strong>Pull result</strong> S′={${(s.selected || []).map((p) => p.key).join(", ") || "∅"}}, x=${s.x}</div>`;
      default:
        return `<div class="entry">${JSON.stringify(s)}</div>`;
    }
  }

  function renderBlocks(targetId, snap) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const renderZone = (label, cls, blocks, zoneId) => {
      let html = `<div class="zone-label ${cls}">${label}</div><div class="blocks">`;
      if (!blocks.length) html += `<div class="empty-block">(empty)</div>`;
      blocks.forEach((b, bi) => {
        const hl = highlight.zone === zoneId && highlight.blockIdx === bi ? " hl" : "";
        html += `<div class="block${hl}"><div class="hdr">block ${bi} · ub ≤ ${b.upperBound === snap.B && zoneId === 1 && bi === blocks.length - 1 ? "B=" + snap.B : b.upperBound}</div><div class="chips">`;
        if (!b.items.length) html += `<span class="chip" style="opacity:.5">empty</span>`;
        b.items.forEach((p) => {
          const pulled = highlight.pulled.has(p.key) ? " pulled" : "";
          html += `<span class="chip${pulled}" title="value ${p.value}">${p.key}:${p.value}</span>`;
        });
        html += `</div></div>`;
      });
      html += `</div>`;
      return html;
    };
    el.innerHTML = `
      <p class="params">M = <code>${snap.M}</code>, B = <code>${snap.B}</code>, |𝒟₀| = ${snap.D0.length} blocks, |𝒟₁| = ${snap.D1.length} blocks</p>
      ${renderZone("𝒟₀ — batch prepends (front = smallest)", "d0", snap.D0, 0)}
      <hr style="border:0;border-top:1px solid var(--border);margin:1rem 0" />
      ${renderZone("𝒟₁ — inserts", "d1", snap.D1, 1)}
    `;
  }

  function showLog(containerId, steps, from = 0) {
    const el = document.getElementById(containerId);
    const slice = steps.slice(from);
    el.innerHTML = slice.map(formatStep).join("") || "<div class='hint'>No events yet.</div>";
    el.scrollTop = el.scrollHeight;
  }

  function parsePrepend(str) {
    return str.split(",").map((part) => {
      const [key, val] = part.trim().split(":");
      if (!key || val === undefined) throw new Error(`Bad pair: ${part}`);
      return { key: key.trim(), value: Number(val) };
    });
  }

  function bindTabs() {
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        const panel = document.getElementById(`panel-${btn.dataset.tab}`);
        if (panel) panel.classList.add("active");
      });
    });
  }

  function bindPlayground() {
    document.getElementById("p-init").onclick = () => {
      const M = Number(document.getElementById("p-M").value);
      const B = Number(document.getElementById("p-B").value);
      playDs = new DStructure(M, B, { logSteps: true });
      playDs.initialize(M, B);
      highlight = { zone: null, blockIdx: null, pulled: new Set() };
      renderBlocks("play-viz", playDs.snapshot());
      document.getElementById("play-status").textContent = `Initialized with M=${M}, B=${B}.`;
      showLog("play-log", playDs.steps);
      document.getElementById("play-feedback").style.display = "none";
    };

    document.getElementById("p-insert").onclick = () => {
      const key = document.getElementById("p-ikey").value.trim();
      const value = Number(document.getElementById("p-ival").value);
      const before = playDs.steps.length;
      const bi = playDs._locateD1Block(value);
      highlight = { zone: 1, blockIdx: bi, pulled: new Set() };
      playDs.insert(key, value);
      renderBlocks("play-viz", playDs.snapshot());
      document.getElementById("play-status").textContent = `Inserted ${key}=${value} into 𝒟₁ block ${bi}.`;
      showLog("play-log", playDs.steps, before);
    };

    document.getElementById("p-prepend-btn").onclick = () => {
      const fb = document.getElementById("play-feedback");
      try {
        const pairs = parsePrepend(document.getElementById("p-prepend").value);
        const before = playDs.steps.length;
        playDs.batchPrepend(pairs);
        highlight = { zone: 0, blockIdx: 0, pulled: new Set() };
        renderBlocks("play-viz", playDs.snapshot());
        document.getElementById("play-status").textContent = `BatchPrepend ${pairs.length} pair(s) to front of 𝒟₀.`;
        showLog("play-log", playDs.steps, before);
        fb.style.display = "none";
      } catch (e) {
        fb.textContent = e.message;
        fb.className = "feedback bad";
        fb.style.display = "block";
      }
    };

    document.getElementById("p-pull").onclick = () => {
      const before = playDs.steps.length;
      const r = playDs.pull();
      highlight.pulled = new Set(r.keys);
      renderBlocks("play-viz", playDs.snapshot());
      document.getElementById("play-status").textContent = `Pull → |S′|=${r.pairs.length}, x=${r.x}. Removed keys from 𝒟.`;
      showLog("play-log", playDs.steps, before);
      highlight.pulled = new Set();
    };
  }

  function bindGuide() {
    const gSel = document.getElementById("g-scenario");
    SCENARIOS.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.name;
      gSel.appendChild(opt);
    });

    function statusForGuideStep(step) {
      if (step.op === "insert") return `Insert ${step.key}=${step.value}`;
      if (step.op === "batchPrepend") return `BatchPrepend ${step.pairs.map((p) => p.key).join(", ")}`;
      if (step.op === "pull") return `Pull (see log for S′ and x)`;
      return String(step.op);
    }

    function syncGuideNav() {
      const prevBtn = document.getElementById("g-prev");
      const nextBtn = document.getElementById("g-next");
      if (prevBtn) prevBtn.disabled = guideOpIdx <= 0;
      if (nextBtn) nextBtn.disabled = guideOpIdx >= guideScenario.ops.length;
    }

    function initGuideDs() {
      guideScenario = SCENARIOS.find((s) => s.id === gSel.value);
      guideDs = new DStructure(guideScenario.M, guideScenario.B, { logSteps: true });
      guideDs.initialize(guideScenario.M, guideScenario.B);
      highlight = { zone: null, blockIdx: null, pulled: new Set() };
      document.getElementById("g-log").innerHTML = "";
    }

    function guideStepMeta() {
      return {
        index: guideOpIdx,
        total: guideScenario?.ops?.length ?? 0,
        op: guideOpIdx > 0 ? guideScenario.ops[guideOpIdx - 1] : null,
        M: guideScenario?.M,
      };
    }

    function syncGuideFlowchart() {
      const flow = globalThis.__dTutorPullFlow;
      if (!flow || !guideDs) return;
      flow.renderPullFlowchart("guide-pull-flow", "guide-pull-caption", guideDs, guideStepMeta());
    }

    function replayGuideTo(appliedCount) {
      initGuideDs();
      for (let i = 0; i < appliedCount; i++) applyGuideOp(guideScenario.ops[i], { quietStatus: true });
      guideOpIdx = appliedCount;
      const st = document.getElementById("g-status");
      if (appliedCount === 0) {
        st.textContent = `Ready: ${guideScenario.name}. Click Next step.`;
      } else if (appliedCount >= guideScenario.ops.length) {
        st.textContent = "Scenario finished.";
      } else {
        st.textContent = `After step ${appliedCount}/${guideScenario.ops.length}: ${statusForGuideStep(guideScenario.ops[appliedCount - 1])}`;
      }
      renderBlocks("guide-viz", guideDs.snapshot());
      syncGuideNav();
      syncGuideFlowchart();
    }

    function resetGuide() {
      replayGuideTo(0);
    }

    function applyGuideOp(step, opts = {}) {
      const before = guideDs.steps.length;
      if (step.op === "insert") {
        const bi = guideDs._locateD1Block(step.value);
        highlight = { zone: 1, blockIdx: bi, pulled: new Set() };
        guideDs.insert(step.key, step.value);
        if (!opts.quietStatus) document.getElementById("g-status").textContent = `Insert ${step.key}=${step.value}`;
      } else if (step.op === "batchPrepend") {
        highlight = { zone: 0, blockIdx: 0, pulled: new Set() };
        guideDs.batchPrepend(step.pairs);
        if (!opts.quietStatus) {
          document.getElementById("g-status").textContent = `BatchPrepend ${step.pairs.map((p) => p.key).join(", ")}`;
        }
      } else if (step.op === "pull") {
        const r = guideDs.pull();
        highlight.pulled = new Set(r.keys);
        if (!opts.quietStatus) {
          document.getElementById("g-status").textContent = `Pull → {${r.keys.join(", ")}} , x=${r.x}`;
        }
        setTimeout(() => {
          highlight.pulled = new Set();
          renderBlocks("guide-viz", guideDs.snapshot());
        }, 600);
      }
      renderBlocks("guide-viz", guideDs.snapshot());
      const el = document.getElementById("g-log");
      el.innerHTML += guideDs.steps.slice(before).map(formatStep).join("");
      el.scrollTop = el.scrollHeight;
    }

    gSel.onchange = resetGuide;
    document.getElementById("g-reset").onclick = resetGuide;
    document.getElementById("g-prev").onclick = () => {
      if (!guideScenario) resetGuide();
      if (guideOpIdx <= 0) return;
      replayGuideTo(guideOpIdx - 1);
    };
    document.getElementById("g-next").onclick = () => {
      if (!guideScenario) resetGuide();
      if (guideOpIdx >= guideScenario.ops.length) return;
      const step = guideScenario.ops[guideOpIdx];
      applyGuideOp(step);
      guideOpIdx++;
      const st = document.getElementById("g-status");
      if (guideOpIdx >= guideScenario.ops.length) st.textContent = "Scenario finished.";
      else st.textContent = `After step ${guideOpIdx}/${guideScenario.ops.length}: ${statusForGuideStep(step)}`;
      syncGuideNav();
      syncGuideFlowchart();
    };
    document.getElementById("g-run").onclick = () => {
      replayGuideTo(guideScenario.ops.length);
    };
    resetGuide();
  }

  function boot() {
    bindTabs();
    bindPlayground();
    bindGuide();
    globalThis.__dTutor = {
      DStructure,
      SCENARIOS,
      playDs: () => playDs,
      runSelfTests() {
        const failures = [];
        if (!globalThis.__dTutorLessons) failures.push("lesson-boot missing");
        else if (globalThis.__dTutorLessons.LESSON_COUNT !== 6) failures.push("lesson count");
        const root = document.querySelector("#lesson-container .lesson-step h2");
        if (!root || !root.textContent.trim()) failures.push("learn panel empty");
        return { ok: failures.length === 0, failures };
      },
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();