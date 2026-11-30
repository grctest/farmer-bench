# Gate 5 — Persistent

Failed canola stands, seedbank, pathogen pressure, lot condition and debts must survive tick, phase and year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `end_phase`, `end_day`, carry-over work orders, second-season planting. | `tools/registry/clock.ts#clockToolEntries` |
| Registration/availability predicate | Clock tools `'*'`; carry-over preserves resumable orders. | `tools/registry.ts#availableToolsForState`, `engine/scheduler/carry-over.ts#autoResumeDecision` |
| Handler | `endPhase` validates at Night close; `runTick` enforces the fixed system set. | `engine/facade.ts#endPhase`, `engine/tick.ts#runTick` |
| Engine mutation | `advanceWeedSeedbank` and `rotationPathogenPressure` retain legacy; stored lots regrade in place. | `engine/soil.ts#advanceWeedSeedbank`, `engine/crop-quality.ts#advanceStoredCropQuality` |
| Scheduler/Night caller | Night writes `fieldHistory`, lot aging, receivables. | `engine/tick.ts#runTick`, `engine/market-system.ts` |
| Persisted state | Four-season `fieldHistory`, `lot.grade`, `finance.receivables`, `clock.yearIndex`. | `engine/state/field-state.ts`, `engine/state/finance-state.ts` |
| Observation/alert | `get_field_status` and `get_inventory` expose persisted legacy and grade. | `tools/registry/observability.ts#observabilityToolEntries` |
| Recovery action | Replant and aeration leave residual crust and grade damage. | `engine/timing-curves.ts#replantEconomics`, `engine/drying.ts#mycotoxinRiskIndex` |
| Buyer/disposal gate | A damp/off-type lot keeps its grade after rollover. | `engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | `assertStateInvariants` on persisted reads; canonical hash dedups snapshots. | `engine/state/invariants.ts#assertStateInvariants`, `engine/facade.ts#stateHash` |

At day 365/730 an unharvested canola stand mints no phantom bushels: `harvestToInventory` requires work-order completion, and `growingCropValueCents` returns zero for a failed stand. The canola-oil IP programme's isolation and document requirements are state-stamped, not recomputed from a caller label, so a rolled-over lot cannot silently gain the premium. `advanceStoredCropQuality` caps loss at 0.95 and drops zero-quantity lots.

Verdict: Fully functional. Evidence class: source-verified.
