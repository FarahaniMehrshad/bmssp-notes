# 𝒟 structure tutor

Interactive page for **Lemma 3.3** in Duan et al. (2025): the block-based partial-sorting structure used inside `BMSSP` — zones **𝒟₀** (BatchPrepend) and **𝒟₁** (Insert), plus **Pull**.

## Run locally

Open directly or serve the folder (both work):

```powershell
Start-Process "E:\bmssp\d-tutor\index.html"
```

Optional:

```powershell
cd E:\bmssp\d-tutor
python -m http.server 8766
```

Visit [http://localhost:8766](http://localhost:8766).

## Tabs

1. **Learn** — six short steps (two zones, insert vs split, BatchPrepend, Pull prefixes).
2. **Playground** — set `M` and `B`, then call `Initialize`, `Insert`, `BatchPrepend`, `Pull` with live block visualization.
3. **Guided scenarios** — step through preset operation sequences (split, pull, BMSSP-style sketch).

### Guided scenarios (𝒟₀ practice)

| Id | Focus |
|----|--------|
| `prepend` | Single BatchPrepend then Pull |
| `d0-multi-block` | Large prepend splits into **multiple 𝒟₀ blocks** |
| `d0-d1-full-prefix` | **Both 𝒟₀ and 𝒟₁** fill Pull prefixes (`\|pool\| > M`) |
| `d0-three-waves` | Three prepend waves + busy 𝒟₁ |
| `d0-double-pull` | Two Pulls with prepends between |
| `d0-mixed-chaos` | Alternating prepend / insert / **two** Pulls |

## Tests

```powershell
npm install
npx playwright install chromium
npm run test:all
```

- `npm test` — scenario invariants (`validate-reference.mjs`)
- `npm run test:e2e` — Playwright: Learn tab visible, playground, guided run (`file://` + `http://`)
- After editing `d-structure.mjs`, run `npm run build:browser` to refresh `d-structure.browser.js`

## Implementation note

Implementation follows Lemma 3.3: linked lists inside blocks, **median partition** (not sort-then-halve) on split, and **linear-time rank selection** on the Pull pool — same operations as the paper sketch.