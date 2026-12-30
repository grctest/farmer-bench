# Stage 07 — Growth and monitoring

**Stage verdict:** Partially functional (F-06 Medium, F-04 Medium, F-03 Medium).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify stand creation, GDD accumulation, stage transition to bloom, and what
`get_field_status` publishes for an agent making decisions.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Stand creation | `src/farmbench/engine/phenology.ts#createCropStand` (yieldPotential = 5,400 / 3 = 1,800 bunch/ac per cut; `flowerCutting` from the catalog plan) | source-verified |
| Thermal advance | `src/farmbench/engine/agronomy.ts#createAgronomySystem` → `phenology.ts#advanceStandDayWithClimate`; `#gddForDay`, `#effectiveGddForDay` | source-verified |
| Stage | `#stageForStandGdd` (flower branch holds at `flowering` from 0.5×target) | source-verified |
| Photoperiod | `#photoperiodFactor` — day-neutral for flowers; only winter wheat is long-day | source-verified |
| Daily quality | `#dailyQualityProduct` with `CROP_STRESS_WEIGHTS.sunflower_flowers = [0.23,0.13,0.18,0.14,0.12,0.2]` | source-verified |
| Field status | `get_field_status`: `crop.id/stage`, `emergedPlantsPerAcre`/`targetPlantsPerAcre`, `predictedFloweringDay`/`floweringProjection`, `floweringHotDays`, `flowerCutting {cutsThisYear, expectedCutsPerYear, gddToNextCut}`, water/nutrient/ET stress, `pollinationPlan`/`pollination`, `rotationPathogenPressure` | source-verified |
| Missing reads | no stem-quality/grade outlook (F-06); `gddToNextCut` uses full target not bloom threshold (F-04); bloom projection stale after cut (F-03) | source-verified |
| Alerts | `observe-alerts.ts#fieldDecisionProjection` (pollination plan, bloom spray risk) | source-verified |
| Invariants | crop stand / zone stand invariants; `flowerCutLedgerError` | source-verified |

## Verified reality

- The stand genuinely advances to `flowering` and stays there across the cut
  window; quality is a geometric daily product.
- The agent can see stage, population, predicted bloom, pollination status,
  water/nitrogen stress and rotation pressure.
- It cannot see a projected stem/bloom grade outlook, and two readouts are
  wrong/stale (F-04, F-03).

## Findings

- F-06 (Medium) — no flower quality outlook.
- F-04 (Medium) — `gddToNextCut` uses the full target.
- F-03 (Medium) — stale bloom projection after a cut.
