# Stage 5 — Cell-cap boundary

**Question:** past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return null?

**Verdict: the *helper* silently returns null, but the *live advance path* is not silent — it logs
a fallback and persists a reason. However, the trigger is resolution-driven, contradicting the
lens.**

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` is `100_000` (:896).
  `#coverageGridForOrder` returns `null` at :976 once `grid.cells > cap`, with no note of its own
  — exactly the prompt's suspected seam for direct callers.
- The live caller re-derives the reason: `advanceWorkOrder` (:1244–1247) sees `grid === null`,
  computes `cells = areaSqM/(cellM²)` (:1292–1295), and for a supported `cellM` with `cells > cap`
  calls `noteMaskFallback(order.id, '<n> cells over cap', onNote)` and sets
  `maskDetail = 'cell-cap'` (:1301–1303). `doneRuns` then use `permilleBandsForProgress`
  (:1305) and `progressPct` stays acres-exact (:1307). Live note chain is the same as Stage 4:
  `onNote` → `emit` effect `WORK_ORDER_MASK_FALLBACK` (`scheduler/index.ts:1124–1130`) →
  `applyEffects` → `state.notices`.
- `workOrderCoverageNote` maps `maskDetail:'cell-cap'` to `{mapState:'unavailable', reason:'cell-cap',
  capValue:100000}` (:1439–1444), surfaced in `get_observation` and rendered by the dashboard
  (`coverage-receipt.tsx:103–118,149–153`). Neither invariants nor progress regress:
  `assertCoverageInvariants(next)` runs at :1327 and the state hub re-checks on commit.

## Gaps — F2 [High]

The fallback is **resolution-driven**, not cap-driven-in-the-abstract:

- Derivation: `coverageGridForOrder` uses `cellM = order.coverage.cellM ?? 10` (:949) and the
  square synthesis `sideM = sqrt(acres * 4046.8564224)` (:952–960). Cells ≈ `acres * 4046.86 / cellM²`.
- On the opening field `F-001` (40 acres, `scenario.ts:707–712`):
  `cellM: 1` ≈ 161,874 cells → `> 100,000` → fallback;
  `cellM: 5` ≈ 6,475 cells and `cellM: 10` ≈ 1,619 cells → full mask. The agent's raster
  resolution choice alone flips the fallback.
- `lat.md/scheduler.md#Coverage and zones` calls the cap "a risk control, not a semantic change"
  and `lat.md/README` frames the lens as fallback "not by raster resolution". Both are true only
  for progress/acres, not for whether the mask degrades.

Secondary: **F6 [Low]** — `coverageGridForOrder` still returns a bare `null` to any direct caller
other than `advanceWorkOrder`, so cap, bad acres and bad geometry are indistinguishable there.
There is no live direct caller in `engine/` or `tools/` today (only `advanceWorkOrder`), so the
impact is an API/ergonomics defect rather than a live agent blocker.

## Fix

- Make the mask decision resolution-independent if that is the intended contract: derive the
  work-order coverage grid at a fixed canonical `cellM` (or cap the effective resolution by
  acres) so `cellM: 1` and `cellM: 10` on the same field yield the same map state. If the
  resolution-sensitive behaviour is intended, publish `derivedCells` in `coverageNote` and
  correct the "not by raster resolution" claim in `lat.md/scheduler.md` and the prompt lens.
- For F6, replace the bare `null` with `{ ok:false, reason:'cell-cap'|'cell-m'|'geometry' }`
  (or export `coverageGridRefusalReason`) so direct callers can distinguish a cap from bad input.

**Evidence:** source-verified (`work-orders.ts:896,949–976,1244–1247,1292–1305,1439–1444`;
`scenario.ts:707–712`; `scheduler/index.ts:1124–1130`; committed test inventory).
