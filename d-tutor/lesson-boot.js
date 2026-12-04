/**
 * Learn tab — loads without ES modules so it works on file:// as well as http.
 */
(function () {
  const LESSONS = [
    {
      title: "Two zones: 𝒟₀ vs 𝒟₁",
      body: `<p><code>𝒟</code> is not one sorted list. It is two sequences of blocks:</p>
        <ul>
          <li><strong style="color:var(--d0)">𝒟₀</strong> — only <code>BatchPrepend</code> (after relaxations in <code>[B′ᵢ, Bᵢ)</code>).</li>
          <li><strong style="color:var(--d1)">𝒟₁</strong> — only ordinary <code>Insert</code> (pivots and new frontier vertices).</li>
        </ul>
        <p>Every ordinary insert goes to <code>𝒟₁</code>, never to <code>𝒟₀</code>.</p>`,
    },
    {
      title: "Inside a block",
      body: `<p>Each block holds at most <code>M</code> key/value pairs in a <strong>linked list</strong> (order does not matter for correctness).</p>
        <p><strong>Across</strong> blocks, values are in sorted order: if block <em>i</em> is left of block <em>j</em>, every value in block <em>i</em> is ≤ every value in block <em>j</em>.</p>
        <p><code>𝒟₁</code> stores an upper bound per block in a balanced BST — inserts binary-search that structure, then append in O(1).</p>`,
    },
    {
      title: "Insert → 𝒟₁ (no global sort)",
      body: `<p>On <code>Insert⟨v, d̂[v]⟩</code>:</p>
        <ol>
          <li>If <code>v</code> exists with a smaller value, keep the old pair.</li>
          <li>Find the block whose upper bound is the smallest <code>≥ d̂[v]</code>.</li>
          <li>Append to that block's list.</li>
          <li>If size <code>&gt; M</code>, <strong>split</strong>: find a median in O(M), put values <code>&lt;</code> median in the first block and the rest in the second (~<code>M/2</code> each) — <strong>in the same linked-list order</strong>, not by sorting the block.</li>
        </ol>
        <p>No sorting of all of <code>𝒟₁</code> happens on each insert.</p>`,
    },
    {
      title: "BatchPrepend → 𝒟₀",
      body: `<p>All values in the batch must be <strong>strictly less</strong> than the current minimum anywhere in <code>𝒟₀ ∪ 𝒟₁</code>.</p>
        <p>That matches BMSSP: prepend only keys tied to distances in <code>[B′ᵢ, Bᵢ)</code>, below what remained in the queue.</p>
        <p>Small batch → one new block prepended to <code>𝒟₀</code>. Large batch → split with medians into several blocks at the front.</p>`,
    },
    {
      title: "Pull — prefix, not full scan",
      body: `<p><code>Pull()</code> returns up to <code>M</code> smallest keys and a separator <code>x</code> for the next recursive call.</p>
        <ol>
          <li>Take a <strong>prefix</strong> of blocks from <code>𝒟₀</code> until ≥ <code>M</code> items or blocks run out.</li>
          <li>Same for <code>𝒟₁</code>.</li>
          <li>Among that pool only, take the <code>M</code> smallest values via linear-time selection (no global sort).</li>
        </ol>
        <p>This is why block-level order matters: the true global mins must lie in those prefixes.</p>`,
    },
    {
      title: "In BMSSP",
      body: `<p>At level <code>l</code>, set <code>M = 2<sup>(l−1)t</sup></code> and insert pivots into <code>𝒟</code>.</p>
        <p>Each loop iteration: <code>Pull</code> → recursive <code>BMSSP</code> on the pulled sources → relax from completed <code>Uᵢ</code> → insert / batch-prepend back into <code>𝒟</code>.</p>
        <p>Use the <strong>Guided scenarios</strong> tab to watch the same operations on toy data.</p>`,
    },
  ];

  let lessonIdx = 0;

  function renderLesson() {
    const L = LESSONS[lessonIdx];
    const root = document.getElementById("lesson-container");
    if (!root || !L) return;
    root.innerHTML = `
      <article class="lesson-step">
        <h2>${L.title}</h2>
        ${L.body}
      </article>`;
    const ind = document.getElementById("lesson-indicator");
    if (ind) ind.textContent = `Step ${lessonIdx + 1} of ${LESSONS.length}`;
    const prev = document.getElementById("lesson-prev");
    const next = document.getElementById("lesson-next");
    if (prev) prev.disabled = lessonIdx === 0;
    if (next) next.disabled = lessonIdx === LESSONS.length - 1;
  }

  function bindLessonNav() {
    const prev = document.getElementById("lesson-prev");
    const next = document.getElementById("lesson-next");
    if (prev) prev.onclick = () => { lessonIdx--; renderLesson(); };
    if (next) next.onclick = () => { lessonIdx++; renderLesson(); };
  }

  function boot() {
    renderLesson();
    bindLessonNav();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  globalThis.__dTutorLessons = { renderLesson, LESSON_COUNT: LESSONS.length };
})();