# Gate 05 — Persistent

Cause, severity, clocks, stamps and history survive their documented ticks, phases and crop years.

## Trace tuple

- **Public tool/action and schema**: `drain`/`end_phase`, `next_season`-style rollover, lot split, herd replacement/transfer.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/engine/facade.ts#endPhase]].
- **Handler / engine mutation**: phase/year boundary in [[src/farmbench/engine/tick.ts#runTick]] and [[src/farmbench/engine/facade.ts#endPhase]].
- **Scheduler/Night caller**: clock slot.
- **Persisted state with absolute ordinals/stamps**: `NoticeState.yearIndex` ([[src/farmbench/engine/state/record-state.ts#NoticeState]]), `FieldState.serviceCreditPostedYearIndex`, `InventoryLotState.heatDamageApplied`, `HealthEpisodeState.startedYearIndex`, `InventoryLotState.lotHoldUntilTick`, `HerdState.antibioticScreenPositive`.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]] uses `daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day)` so a prior-year deadline cannot read as current; stale-notice handling uses `notice.yearIndex` (`observe-alerts.ts:3763`).
- **Recovery action**: n/a (persistence).
- **Buyer/disposal gate**: lot grade/hold read after rollover by [[src/farmbench/engine/drying.ts#effectiveGradeForLot]] and [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]] at the year boundary; ledger period close in [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]], [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]].
- **Evidence class**: source-verified.

## Assessment

All audited consequence fields are absolute ordinals or boolean/idempotency stamps, so none is keyed to "yesterday" or to a phase-local index. The snapshot digest check ([[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]]) rejects a persisted row whose bytes were reclassified. `serviceCreditPostedYearIndex` guards the one-time cover-mix credit against duplicate termination across phases (`crop-operations.ts:1552`). No silent-reset field was found in the audited seams. The 730-day carry-over row is source-reasoned, not replayed.

**Result: PASS.**
