# Gate 03 — Progressive and bounded — corn

Gate statement: corn losses worsen with elapsed time and exposure under clamps and integer settlement, with no instant reset.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Same plant/spray/harvest/store orders at increasing delays; Night ticks advance exposure |
| Registration/availability predicate | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` bound the late tail |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` selects `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` |
| Engine mutation | Late tiers 0.005/day then 0.015/day; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`; drought via `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over `src/farmbench/engine/yield.ts#WATER_STRESS_KY` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Yield factor, moisture, `wetHoldingHours`, grade via `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`; integer bushels at settlement |
| Observation/alert | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; drydown/moisture views via `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Recovery action | Late replant still pays full seed cost under `#replantEconomics`; drying cost scales with moisture via `#estimateDrying` |
| Buyer/disposal gate | `src/farmbench/engine/grade-discounts.ts` ladder consumed by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Single-post ledger (`src/farmbench/engine/ledger.ts#postLedgerEntry`) and invariants (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) |

Verdict: Pass (advisory note: `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` and `src/farmbench/engine/yield.ts#waterStressFactor` are advisory-only; live paths are `lodgingStressFactor` and `etDeficitYieldFactor`).
Evidence class: source-verified.
