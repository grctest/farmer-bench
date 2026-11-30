# Gate 7 — Recoverable at real cost (oats)

Replant, spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage and correct bushel accounting.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Replant is a second `plant_field` with `replant:true` (fresh 2.5 bu/ac debit); spray/dry/dispose ride standard verbs in `TOOL_REGISTRY`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` |
| Registration/availability predicate | `replantTriggered` gates eligibility; drying gated by `binEntryAllowed` and bounded by dryer capacity; disposal always available. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/drying.ts#binEntryAllowed` |
| Handler | `isBoundWorkOrder` binds the recovery order so seed/chemical/fuel post once; duplicate completion keys on order id. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` |
| Engine mutation | Replant rewrites the stand; spray writes residue consumed by `diseaseSeverityYieldFactor`; `estimateDrying` + `aerationEquilibriumMoisturePct` lower moisture toward the 12–13% safe band without restoring killed stand, shatter, or mould grade. | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor` |
| Scheduler/Night caller | Recovery applies through the scheduler hook and Night single-writer stamps; `clearWetClockIfDry`-style logic clears the wet clock only when actually dry. | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Post-recovery state keeps residual history: replant debt, remaining `infectionPressure`, downgraded grade where mould already struck; bushel debits accumulate correctly. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | Post-recovery `buildObservation` shows bounded improvement plus residual damage, not a full reset. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | This gate IS the recovery action: replant, corrective spray, drying/aeration, disposal — each paid, bounded, once-only. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Dried lots re-enter `effectiveGradeForLot`; mouldy/low-test-weight lots stay discounted or refused — drying never launders grade. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | `settleAgronomyCharges` + `postLedgerEntry` charge seed (bu), N, spray, drying once each; `computeNav` reflects residual loss. | `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified
