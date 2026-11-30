# Gate 7 — Recoverable at real cost (corn)

Replant, corrective spray, drying/aeration, cleanup and disposal are reachable, bounded and charged once, with residual damage and no free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` with `replant:true`, `spray_field`, `fertilize_field`, drying/aeration and sale tools are published with cost-bearing schemas. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry-work-order-planting.ts` |
| Registration/availability predicate | `isBoundWorkOrder` gates seed spend on a bound/reserved order, so a proposed replant does not consume seed for free or in error. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` |
| Handler | `applyCropWorkOrderCompletion` applies replant/spray/fertilize effects keyed by order id; duplicate completion settles the same effect data. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `replantTriggered` decides the second pass from surviving population; `replantEconomics` prices it; `applySprayWorkOrder` and `sprayCoverageEfficacy` grade the corrective spray; `estimateDrying`/`planDryerBatch` conserve dry matter and clear wet clocks. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/drying.ts#estimateDrying` |
| Scheduler/Night caller | Bound replant orders run through the scheduler; aeration and wet-clock clearing run in the night pass. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Persisted state | A replant reopens `cropStand` but preserves field history, seedbank and pathogen pressure; spray residue survives work-order settlement; drying writes lower moisture and cleared clocks. | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Observation/alert | `replantEconomics` and `noticeEnablingTool` surface the paid option; storage risk readouts show the expected post-drying state. | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Bounded by `MAX_DRYER_BUSHELS_PER_CALL` (500 bu/h × 10 h = 5000 bu), dryer air ceiling `MAX_DRYING_AIR_TEMP_C` 60 °C, and per-order charge stamps; residual grade/pathogen history remains. | `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL`, `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` |
| Buyer/disposal gate | A recovered lot is still graded by `effectiveGradeForLot`; a sample lot stays sample even after a caller pays for drying if the mycotoxin index remains ≥50. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Ledger/NAV settlement | Seed, labour, fuel, drying fee and freight post through `postLedgerEntry` exactly once; `settleAgronomyCharges` uses a single-writer marker. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |

Anti-free-recovery: each recovery is a paid order; no path restores a failed stand to undamaged yield, erases field history, or mints a graded premium lot. `clearWetClockIfDry` only clears a wet clock when the lot has an unprofiled-safe moisture, so recovery is state-conditional.

Verdict: Fully functional
Evidence class: source-verified
