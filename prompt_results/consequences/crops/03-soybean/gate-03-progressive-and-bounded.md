# Gate 03 — Progressive and bounded — soybean

Gate statement: pod loss, shatter, moisture, spoilage, and pest losses worsen with exposure under clamps and integer settlement.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Increasing delays; faster combine settings; longer wet storage |
| Registration/availability predicate | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor('soybean', day)` |
| Engine mutation | Own window 140–156 with tiers 0.004/0.012 per day; shatter rule (0.5 bu/ac) and EMC moisture constants (provisional); `src/farmbench/engine/timing-curves.ts#shatterLossFactor`; drought via `etDeficitYieldFactor` over `WATER_STRESS_KY` |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Yield factor, cracked-seed dockage, moisture, `wetHoldingHours`, grade (`#grainGradeAfterStorageDays`); integer bushels |
| Observation/alert | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Recovery action | Bounded replant/drying (`#replantEconomics`, `#estimateDrying`) |
| Buyer/disposal gate | Grade ladder; contract fallback `#contractSettlementMode` / `#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Once-only posts; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass (advisory note: `lodgingLossFactor`, `waterStressFactor`, and `pollinationSensitivityForEffect` are advisory-only; live paths are `lodgingStressFactor`, `etDeficitYieldFactor`, pollination factor).
Evidence class: source-verified.
