# Gate 7 — Recoverable at real cost (winter wheat)

Replant, Feekes-timed spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Replant is a second `plant_field` with `replant:true`; spray/dry/dispose ride the standard spray, drying and disposal verbs in `TOOL_REGISTRY`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | `replantTriggered` gates eligibility (thin/crusted/frost-killed autumn stand); drying gated by `binEntryAllowed`; disposal always available for unsellable lots. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/drying.ts#binEntryAllowed` |
| Handler | `isBoundWorkOrder` binds the recovery order so seed/chemical/fuel post once; duplicate completion keys on order id. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` |
| Engine mutation | Replant rewrites the stand with a fresh chill clock; spray writes residue that `diseaseSeverityYieldFactor` consumes; `estimateDrying` + `aerationEquilibriumMoisturePct` lower moisture toward the 12–13.5% safe band without restoring chill, shatter or DON. | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor` |
| Scheduler/Night caller | Recovery effects apply through the scheduler hook and Night single-writer stamps; `clearWetClockIfDry` clears the wet clock only when actually dry. | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Post-recovery state keeps residual history: replant debt, reduced chill runway, remaining `infectionPressure`, downgraded grade where DON/sprout already struck. | `src/farmbench/engine/phenology.ts#vernalizationProgress` |
| Observation/alert | Post-recovery `buildObservation` shows the bounded improvement and the residual damage, not a full reset. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | This gate IS the recovery action: autumn replant, Feekes spray, drying/aeration, disposal — each paid, bounded, once-only. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Dried lots re-enter `effectiveGradeForLot`; DON/sprout-damaged lots stay discounted or refused — drying never launders grade. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | `settleAgronomyCharges` + `postLedgerEntry` charge seed/spray/drying once each; `computeNav` reflects residual loss. | `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified
