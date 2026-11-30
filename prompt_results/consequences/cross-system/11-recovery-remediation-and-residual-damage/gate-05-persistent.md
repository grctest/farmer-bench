# Gate 05 — Persistent

Residual grade, hold, withdrawal, residue debit, wear/replacement history, perennial yield history, and liability markers survive ticks, phases, and crop-year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Read tools report the same residual truth after rollover | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Registration/availability predicate | No availability rule clears holds or debits at a boundary | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | No handler reclassifies damage at day 365, split, merge, or transfer | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Grade, withdrawal, and residue state only change through priced recovery | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor` |
| Scheduler/Night caller | Year rollover advances the clock without clearing residual stamps | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Wear history, yield history, and liability markers endure in state | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Observation/alert | Post-boundary alerts read the same residual hold/debit/grade | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Partial cull and block removal keep replacement history visible | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Buyer/disposal gate | Re-sale consumes post-recovery grade/condition with residual discount | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` |
| Ledger/NAV settlement | Residue bucket and NAV read the same persisted residual in the new year | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: **Fully functional**

Evidence class: source-verified
