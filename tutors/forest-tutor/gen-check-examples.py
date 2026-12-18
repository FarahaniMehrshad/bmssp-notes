# Quick validation before pasting into index.html
INF = 1e15

def run(ex):
    d = {n: INF for n in ex["nodes"]}
    for s in ex["S"]:
        d[s] = ex.get("initialD", {}).get(s, 0)
    W = set(ex["S"])
    Wprev = set(ex["S"])
    for _ in range(ex["k"]):
        Wi = set()
        for u, v, w in ex["edges"]:
            if u not in Wprev:
                continue
            nd = d[u] + w
            if nd <= d[v]:
                if nd < d[v]:
                    d[v] = nd
                if nd < INF:
                    Wi.add(v)
        W |= Wi
        Wprev = Wi
        if not Wi:
            break
    F = [
        (u, v)
        for u, v, w in ex["edges"]
        if u in W and v in W and abs(d[v] - (d[u] + w)) < 1e-9 and d[v] < INF
    ]
    ch = {n: [] for n in ex["nodes"]}
    for u, v in F:
        ch[u].append(v)
    def sz(r):
        st, seen, c = [r], set(), 0
        while st:
            v = st.pop()
            if v in seen or v not in W:
                continue
            seen.add(v)
            c += 1
            st.extend(ch[v])
        return c
    P = [s for s in ex["S"] if sz(s) >= ex["k"]]
    indeg = {}
    for _, v in F:
        indeg[v] = indeg.get(v, 0) + 1
    multi = [v for v, c in indeg.items() if c > 1]
    return dict(id=ex["id"], W=len(W), F=len(F), P=P, k=ex["k"], multi_in=multi)

NEW = [
    dict(
        id="octopus",
        k=3,
        S=["s"],
        nodes=["s", "trap"]
        + [f"a{i}" for i in range(1, 5)]
        + [f"b{i}" for i in range(1, 5)]
        + [f"c{i}" for i in range(1, 5)],
        edges=[("s", f"a{i}", 1) for i in range(1, 5)]
        + [(f"a{i}", f"b{i}", 1) for i in range(1, 5)]
        + [(f"b{i}", f"c{i}", 1) for i in range(1, 5)]
        + [("s", "trap", 9), ("trap", "c1", 1)],
        initialD={"s": 0},
    ),
    dict(
        id="triple-campaign",
        k=3,
        S=["p", "q", "r"],
        nodes=["p", "q", "r", "p1", "p2", "p3", "q1", "q2", "q3", "r1", "r2", "r3", "hub"],
        edges=[
            ("p", "p1", 2),
            ("p1", "p2", 1),
            ("p2", "p3", 1),
            ("p2", "hub", 1),
            ("q", "q1", 1),
            ("q1", "q2", 1),
            ("q2", "q3", 1),
            ("q2", "hub", 3),
            ("r", "r1", 1),
            ("r1", "r2", 1),
            ("r2", "r3", 1),
            ("r3", "hub", 2),
        ],
        initialD={"p": 0, "q": 0, "r": 0},
    ),
    dict(
        id="merge-race",
        k=3,
        S=["s", "t"],
        nodes=["s", "t", "sa", "sb", "ta", "tb", "m", "xs", "xt", "d"],
        edges=[
            ("s", "sa", 1),
            ("sa", "sb", 1),
            ("sb", "m", 1),
            ("t", "ta", 1),
            ("ta", "tb", 1),
            ("tb", "m", 2),
            ("sb", "xs", 4),
            ("xs", "d", 1),
            ("ta", "xt", 5),
            ("m", "d", 5),
        ],
        initialD={"s": 0, "t": 0},
    ),
    dict(
        id="wide-dag",
        k=3,
        S=["s"],
        nodes=["s", "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "m"],
        edges=[
            ("s", "a", 1),
            ("s", "b", 1),
            ("s", "c", 1),
            ("a", "d", 1),
            ("a", "e", 1),
            ("b", "f", 1),
            ("b", "g", 1),
            ("c", "h", 1),
            ("c", "i", 1),
            ("d", "j", 1),
            ("e", "k", 1),
            ("f", "j", 2),
            ("g", "k", 2),
            ("h", "m", 1),
            ("i", "m", 2),
        ],
        initialD={"s": 0},
    ),
    dict(
        id="k4-binary",
        k=4,
        S=["s"],
        nodes=["s", "l1a", "l1b", "l2a", "l2b", "l2c", "l2d", "l3a", "l3b", "l3c", "l3d", "l3e", "l3f", "l3g", "l3h"],
        edges=[
            ("s", "l1a", 1),
            ("s", "l1b", 1),
            ("l1a", "l2a", 1),
            ("l1a", "l2b", 1),
            ("l1b", "l2c", 1),
            ("l1b", "l2d", 1),
            ("l2a", "l3a", 1),
            ("l2a", "l3b", 1),
            ("l2b", "l3c", 1),
            ("l2b", "l3d", 1),
            ("l2c", "l3e", 1),
            ("l2c", "l3f", 1),
            ("l2d", "l3g", 1),
            ("l2d", "l3h", 1),
        ],
        initialD={"s": 0},
    ),
    dict(
        id="lattice-traps",
        k=3,
        S=["s"],
        nodes=["s", "a", "b", "c", "d", "e", "f", "g", "h", "z"],
        edges=[
            ("s", "a", 1),
            ("s", "b", 2),
            ("a", "c", 1),
            ("b", "c", 1),
            ("a", "d", 3),
            ("d", "e", 1),
            ("c", "f", 1),
            ("b", "f", 2),
            ("c", "g", 1),
            ("f", "g", 2),
            ("g", "h", 1),
            ("e", "h", 5),
            ("b", "z", 1),
            ("z", "h", 5),
        ],
        initialD={"s": 0},
    ),
]

for ex in NEW:
    print(run(ex))