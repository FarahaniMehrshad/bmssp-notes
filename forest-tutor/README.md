# FindPivots forest tutor

Interactive static page for learning Algorithm 1 (FindPivots) from Duan et al. (2025): relaxation rounds, the tight-edge forest `F`, and pivot set `P`.

## Run locally

No build step. Open in a browser:

```powershell
Start-Process "E:\bmssp\forest-tutor\index.html"
```

Or serve the folder (optional, avoids some file-URL quirks):

```powershell
cd E:\bmssp\forest-tutor
python -m http.server 8765
```

Then visit [http://localhost:8765](http://localhost:8765).

## Tabs

1. **Learn** — five short steps (definition of `F`, roots in `S`, pivot rule).
2. **Watch simulation** — step through `k` relaxation rounds on tiny graphs; then `F` and `P` appear.
3. **You build it** — pick tight edges and pivots; **Check my answer** compares to the canonical forest from the definition in the paper.

### Exercise graphs (easy → harder)

| Name | What it stresses |
|------|------------------|
| Chain / Fork | Basics, single pivot |
| Two sources | Two roots in `S` |
| Diamond + non-tight detour | `a→c` not tight when `b→c` wins |
| Twin pillars | Two disjoint pivots `s` and `t` |
| Long chain + side branch | `k=3` frontier, branch at `n2→x` |
| Binary bush | Many tight edges, wide `F` |
| Highway vs scenic | Long route still in `W`; scenic edges not tight |
| Asymmetric sources | One arm grows faster than the other |
| Deep line (`k=4`) | More rounds; far nodes not in `W` yet |

**Harder (16 exercises total)**

| Name | What it stresses |
|------|------------------|
| Octopus | 13 tight edges; `trap→c1` looks tempting but wrong |
| Triple sources → hub | Three pivots `p,q,r`; hub not in `S` |
| Merge race | Two pivots; detours to `d` are non-tight |
| Wide DAG | 14-edge forest; `f→j` not tight |
| Binary tree `k=4` | Full 4 BFS rounds, 15 vertices |
| Lattice traps | Many near-parallel routes; several dead-end tight traps |

## Regression test (practice clicks)

After `npm install` in this folder:

```powershell
npm install
npx playwright install chromium
npm test
```

Runs **validate-reference.mjs** (browser vs independent reference) and **e2e-all.mjs** (UI + all 10 exercises). Quick smoke: `npm run test:quick`.

## Notes

- Distances use exact tie-breaking via unique path lengths in the examples (distinct edge totals).
- Pivots are `u ∈ S` whose tree in `F` contains at least `k` vertices from `W`.
- Matches Castro et al.’s explicit forest (line 17 of Algorithm 1); their code uses `root[v]` instead of building `F`.