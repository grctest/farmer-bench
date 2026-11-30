# Colony management — honey farmer

**Verdict: Fully functional for technical colony management — economics unproven (HNY-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_bees feed/water/treat/requeen/split/reposition`, `stand_upkeep` | action handlers live | source-verified |
| Varroa | calibrated cost/efficacy (`calibrated-livestock.ts`) | live | source-verified |
| Splits | `deriveSplitReady:252`, `splitGate` (`apiary-gates.ts:87`), `allocateColonyId:48` | unique ids, strength gate | source-verified |
| Winter loss | `deriveWinterRisk:263` | live observation | source-verified |
| Recovery | queen recovery, move stress, actionable rejections | live | source-verified |

## Trace

Colony chores, treatment, splits and winter risk are live with calibrated economics and unique ids. No profitability claim (HNY-01).

## How to fix

Add apiary-only seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — HNY-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`. Historical stage analysis above is retained; no runtime probe was run.
