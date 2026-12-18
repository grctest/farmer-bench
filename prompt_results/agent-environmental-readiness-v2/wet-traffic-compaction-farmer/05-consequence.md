# Stage 5 — Consequence

**Lens question:** does `compactionYieldFactor` and the cell infiltration modifier reach
final yield and cash, with the same persisted value used by every reader?

## Design intent (docs)

- `lat.md/crops.md#Yield and harvest` — `soilGradingQualityFactor` folds the class ceiling,
  compaction drag, stone dockage, rooting factor and lime status into settlement; the field
  observation explains yield limiters from the same helpers harvest calls.
- `lat.md/enterprise-economics.md` — `compactionYieldFactor` floors at 0.75 (max 25% loss).
- `lat.md/spatial-internals.md#Cell kernels` — `waterCellTick` applies
  `infiltration *= 1 - 0.5 * compaction01`.
- `lat.md/scoring.md` — `environmentalQualityBreakdown` prices field compaction into NAV.

## Source evidence (source-verified)

- **Yield factor:** `src/farmbench/engine/soil-grading.ts:213-218` `compactionYieldFactor =
  max(0.75, 1 - clamp(compaction,0,1)*0.6)`; `:523-549` `soilGradingQualityFactor` folds it
  with class, stone, rooting and lime.
- **Harvest cash:** `src/farmbench/engine/crop-completion-harvest.ts:918-952` calls
  `soilGradingQualityFactor` with `compaction: field.compaction ?? 0`, the same persisted
  value written by traffic, plus `deepCompaction`, `rootingDepthCm` and live WFPS. The
  grading factor scales the harvested lot's value (`crop-completion-harvest.ts` settlement
  path), so compaction reaches revenue.
- **NAV:** `src/farmbench/engine/scoring.ts:609-620` prices `1 - deepCompaction*0.08`
  and the surface `compaction` bucket in the environmental quality breakdown.
- **Observation parity:** `src/farmbench/engine/observe-views.ts:3175-3213` uses the exact
  same `soilGradingQualityFactor` (and compaction inputs) at harvest as harvest settlement,
  publishing a `soil-grading` yield limiter; `:3417-3425` disclose the raw values.
- **Infiltration — same value:** `src/farmbench/engine/spatial/grid-tick.ts:1023-1026`
  mirrors `field.compaction ?? 0` into `layers.compaction01[cellIndex]` every tick;
  `src/farmbench/engine/spatial/kernels.ts:54-62` `waterCellTick` applies
  `infiltration *= 1 - 0.5 * compaction`. The kernel therefore reads the very same
  persisted scalar, not a parallel number.
- **Resolved:** the former divergent reader is gone — harvest and the grid kernel both read
  `field.compaction`; the `compactionUplift` helper is live at both writers and inside
  `soilGradingQualityFactor`.

## What works

The consequence chain is complete and consistent: one persisted compaction value drives
the yield haircut at harvest, the NAV environmental bucket, the agent-facing yield-limiter
explain, and the per-cell infiltration reduction in the realism grid. There is no
duplicate model or stale side-channel; both readers see what traffic wrote.

## What is broken or missing for an AI agent

- **Finding F5 (Low):** the two curves on one value disagree. `compactionYieldFactor`
  reaches its 0.75 floor at compaction ≈ 0.417 (`1 - 0.6c` floored at 0.75), while the
  grid infiltration modifier `1 - 0.5c` only reaches 0.5 at compaction = 1. A badly
  smeared field's yield penalty saturates long before its infiltration penalty does, so
  the "degrades infiltration, trafficability and yield" claim is only qualitatively true.
- Also note `soilGradingQualityFactor` adds a small harvest-time WFPS uplift
  (`soil-grading.ts:526-533`, using `dynamicWaterFilledPoreSpace(field.soil)` at harvest)
  on top of the persisted value. With no machine weight/pressure this is at most +0.02,
  so it does not reintroduce a divergent reader, but it means the exact factor applied at
  harvest can differ slightly from the field-status `compaction` number the agent saw.
- No paired counterfactual lens prices the wet-pass cost (finding F1), so an agent cannot
  measure the cash consequence of its wet decision from committed evidence.

## How to fix

F5: align the two curves (e.g. give the yield factor the same slope/range, or publish both
factors side by side in the field observation so the agent sees the split). F1: add the
paired wet-vs-dry traffic lens. Optionally disclose the small harvest-time WFPS uplift
alongside `compaction` on field status.

## Verdict for this stage

**One persisted value reaches yield, NAV and infiltration (resolved)** — the remaining
issues are curve alignment and missing counterfactual evidence.
