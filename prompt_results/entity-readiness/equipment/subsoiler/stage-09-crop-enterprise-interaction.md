# Stage 9: Interaction with the crop enterprise it serves

Verdict: **Functional**, with a mechanism nuance: the crop benefit of a deep
pass reaches harvest through the soil-grading factor, not directly through
water/nutrient uptake.

Trace: `till` order completes → `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts:1585`) → deep branch `1903-1945` →
persisted `deepCompaction`/`rootingDepthCm` (`1966-2016`) → `get_soil_report`
and harvest settlement `soilGradingQualityFactor`
(`src/farmbench/engine/soil-grading.ts:533-555`) consumed at
`src/farmbench/engine/crop-completion-harvest.ts:700`.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Subsoil-to-field loop is not record-only | `crop-operations.ts:1903-2016` | Deep compaction, rooting depth, compaction, residue, weed seedbank written | source-verified |
| Subsequent crop sees the improvement | `soil-grading.ts:549-551` `1 − deepCompaction×0.08 + (rootingDepthCm−60)×0.0005`; consumer `crop-completion-harvest.ts:700` | Yes, as a grading/quality factor at harvest | source-verified |
| Improvement is specifically water/nutrient uptake | searched `rootingDepthCm`/`deepCompaction` consumers | No uptake reader: soil water/N pools are not changed by the pass, only organic matter bumps | source-verified (absence) |
| No-till field refuses the order | `tillage-policy.ts:81-110`; `registry-work-orders.ts:531-541` | `TILLAGE_SYSTEM_CONFLICT` | source-verified |
| High fuel cost charged against benefit | `deepTillFuelUpliftPct` `machinery-system.ts:972-1035`; fuel post in scheduler | Yes | source-verified |
| Worn subsoiler relieves less | `conditionFactor` in `crop-operations.ts:1856-1885`; `machineWorkRateFactor` | Worn unit retains more compaction and works fewer acres/h | source-verified |

## Findings

- **UPTAKE-CLAIM-NUANCE** (Low): the brief promises water/nutrient uptake; the
  real consequence is the harvest soil-grading factor plus an observation
  carryover alert (`src/farmbench/engine/observe-alerts.ts:2575-2608`). Fix:
  document the grading path, or wire rooting depth into water/N uptake if that
  is intended. Positive: a deeper root zone raises available water uptake.
  Negative: a shallow pass leaves uptake unchanged.
