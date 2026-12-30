# Gate 5 — Persistent

| Trace element | Value |
|---|---|
| Public tool/action and schema | Any consequence trigger from gates 1-2, then `end_phase`/`drain`/day rollover |
| Registration/availability predicate | `end_phase` is a phase-advance tool; `end_day` Night rollover |
| Handler | `facade.ts#endPhase`, `runner/dispatcher.ts#closePhaseAtRoundLimit` |
| Engine mutation | `clock.ts#advancePhase` increments day/`yearIndex`; state is spread (never silently cleared) |
| Scheduler/Night caller | `tick.ts#runTick`, `systems.ts#createStandardSystems` |
| Persisted state | Absolute ordinals: `HealthEpisodeState.startedYearIndex`, `FieldState.serviceCreditPostedYearIndex`, `HerdState.quarantineUntilDay`, `InventoryLotState.lotHoldUntilTick`; year-indexed `NoticeState.yearIndex` |
| Observation/alert | `observe.ts#buildObservation` reads current persisted values after rollover |
| Recovery action | Paid remediation retains history (`heatDamageApplied`, treatment records) |
| Buyer/disposal gate | Gates read persisted grade/hold after rollover |
| Ledger/NAV settlement | `writeSnapshotImpl` dedups `(run_id,tick,state_hash)`; `parseSnapshotRow` re-verifies hash + invariants |
| Exact source symbol(s) | `engine/state/record-state.ts#NoticeState`, `engine/state/field-state.ts#FieldState`, `engine/drying.ts#clearWetClockIfDry`, `persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Evidence class | source-verified |

**Gate verdict: Partially functional.** Absolute-day stamps and bounded history
survive ticks, phases and crop-year rollover. Two history-retention gaps: (F-04)
`clearWetClockIfDry` sets `wetHoldingHours`/`wetHoldingLimitHours` to `undefined`
once a lot reaches safe moisture, so the prior wet exposure is only retained when
an outright `heatDamageApplied` stamp was written; (F-05) `HealthEpisodeState.herdId`
is not referentially validated.
