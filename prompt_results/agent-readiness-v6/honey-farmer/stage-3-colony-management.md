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
