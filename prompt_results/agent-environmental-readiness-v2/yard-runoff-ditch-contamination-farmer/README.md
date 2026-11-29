# The yard-runoff ditch-contamination farmer — audit index

**Verdict: Partially functional.** The routing helper computes a real share, the waterway helpers are live, and a priced neighbour-complaint/standing mechanic exists in the world. The central suspected seam **reproduces**: `yardRunoffRouting` has a single live call site, `drainageNightEffects`, whose only Night caller hardcodes `contained: true` and `yardRunoffTowardDitch: false`. The computed contamination share can never fire; no contamination event or complaint follows from a wet uncontained yard.

**Technical support:** partial (routing math works in isolation and in a read-only readout, but is neutralised at the live call site). **Economic viability:** not established — no dispatcher probe was authorized and the consequence path is unreachable.

Evidence labels: **source-verified** for every finding (direct reads of current `src/` and `lat.md/`). Runtime behavior **not re-probed**; committed artifacts are not used as current proof.

## Stage map (prompt §3)

| # | Stage | Doc | State |
|---|---|---|---|
| 1 | Orientation — containment, ditch, last rain exposed | `stage-1-orientation.md` | partial |
| 2 | Routing — share derived from rain/containment | `stage-2-routing.md` | helper works, live input forged |
| 3 | Conveyance — mass into waterway | `stage-3-conveyance.md` | partial (readout only) |
| 4 | Consequence — complaint / standing | `stage-4-consequence.md` | **broken** |
| 5 | Profit — wet-year cost vs contained yard | `stage-5-profit.md` | not established |

Findings and exact fixes: `findings-and-fixes.md`. Now-fixed: none — the hardcoded-containment seam reproduces on current source.
