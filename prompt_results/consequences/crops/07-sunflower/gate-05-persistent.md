# Gate 5 — Persistent

Failed stands, seedbank, Sclerotinia pressure, lot condition and debts must survive tick, phase and year boundaries without silent healing.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field`, `terminate_work_order`, `manage_storage`, `end_phase`/`end_day`. | `tools/registry.ts#TOOL_REGISTRY`, `tools/registry/clock.ts#clockToolEntries` |
| Registration/availability predicate | Clock and scheduler tools phase-gated in `'*'`/`M/A/E`; carry-over automation preserved. | `tools/registry.ts#availableToolsForState`, `engine/scheduler/carry-over.ts#autoResumeDecision` |
| Handler | `endPhase` validates invariants at Night close; `runTick` runs the fixed system set. | `engine/facade.ts#endPhase`, `engine/tick.ts#runTick` |
| Engine mutation | `advanceWeedSeedbank` and `rotationPathogenPressure` retain field legacy; stored lots regrade in place. | `engine/soil.ts#advanceWeedSeedbank`, `engine/crop-quality.ts#advanceStoredCropQuality` |
| Scheduler/Night caller | Night passes write `fieldHistory`, lot aging and receivables each day. | `engine/tick.ts#runTick`, `engine/agronomy.ts#createAgronomySystem` |
| Persisted state | `field.fieldHistory` bounded to four seasons; `state.inventory`, `finance.receivables`, `clock.yearIndex`. | `engine/state/field-state.ts`, `engine/state/storage-state.ts`, `engine/state/finance-state.ts` |
| Observation/alert | `get_field_status` publishes crop guide and soil legacy; storage notices persist. | `tools/registry/observability.ts#observabilityToolEntries`, `engine/observe.ts#buildObservation` |
| Recovery action | Replant, spray and aeration charge once and leave residual damage. | `engine/timing-curves.ts#replantEconomics`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | A damaged lot keeps grade at every outlet; no year-rollover label reset exists. | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | `assertStateInvariants` runs on persisted reads; snapshots hash canonical state. | `engine/state/invariants.ts#assertStateInvariants`, `engine/facade.ts#stateHash` |

At day 365/730 an unharvested sunflower stand is not minted into inventory: lots are created only by `harvestToInventory` through work-order completion, and `growingCropValueCents` returns zero for a failed or non-annual stand. `fieldHistory` keeps the last four seasons through `field-history.ts#rotationAcceptance`, and `rotationPathogenPressure` reads the Sclerotinia host group across that window, so a preceding dry bean still charges a sunflower successor after rollover. `advanceStoredCropQuality` caps cumulative loss at 0.95 and drops zero-quantity lots, preventing an invariant failure rather than healing damage.

Verdict: Fully functional. Evidence class: source-verified.
