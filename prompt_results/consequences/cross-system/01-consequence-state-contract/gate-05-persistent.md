# Gate 5 — Persistent

**Required proof:** cause, severity, clocks, stamps and history survive their documented ticks, phases and crop years; no effect vanishes on tick, phase or day-365 rollover; no field resets silently.

**Verdict: Partially functional** (source-verified). Absolute ordinals and year stamps are used correctly across day 365; two persistence defects remain (F-01-02 episode roll-off; F-01-08 unbounded notices).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | any tool that writes a stamped record; `end_phase`/`end_day`/`advance_one_day` to cross day 365 (`src/farmbench/tools/registry/clock.ts#clockToolEntries`) |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; clock tools are always available |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` → `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` |
| Engine mutation | `src/farmbench/engine/clock.ts#advancePhase` rolls day 365 to `{ yearIndex+1, day:1 }` without touching any other state field |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` advances the clock first, then runs every Night system on the rolled clock |
| Persisted state | `NoticeState.yearIndex` (`src/farmbench/engine/state/record-state.ts#NoticeState`) · `FieldState.serviceCreditPostedYearIndex` · `InventoryLotState.heatDamageApplied` · `HealthEpisodeState.startedYearIndex` · `WorkOrderState.dueYearIndex`/`pausedYearIndex` · `HerdState.quarantineUntilDay` (absolute ordinal) |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#previousDayResult` reconstructs the previous absolute day (`DAYS_PER_CROP_YEAR` arithmetic); `#namedDeadlines` uses `daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day)` |
| Recovery action | n/a for persistence |
| Buyer/disposal gate | year-stamped gates compare absolute ordinals, e.g. `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`ordinal = yearIndex*365+day`), `src/farmbench/engine/waste-system.ts#wasteDayOrdinal` |
| Ledger/NAV settlement | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates year/day pairs on every Night close; snapshot hash binds the year |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/observe-alerts.ts#previousDayResult`; `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` |
| Evidence class | source-verified |

## Verified persistence properties

- `advancePhase` is the only clock rollover and performs no state reset (`src/farmbench/engine/clock.ts` lines 122-130).
- Pause age, overdue age, quarantine and material episodes use `yearIndex*365+day` ordinals when the year is supplied (`#pausedDays`, `#overdueDays`, `#absoluteDueDay`).
- `previousDayResult` derives the previous date from absolute days, so day 1 of a new year reads day 365 of the old year (`src/farmbench/engine/observe-alerts.ts` lines 367-376) and filters notices by both day and `yearIndex` (lines 418-423).
- `assertStateInvariants` rejects malformed year/day pairs on optional seams (`src/farmbench/engine/state/invariants-foundation.ts#assertHealthEpisodeSeams` uses `optionalDate`).

## Persistence defects

- **F-01-02 (High):** an open `HealthEpisodeState` is dropped by the 64-row slice in `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode`, and its `herdId` is not migrated on herd replacement. Both make a sale-blocking consequence vanish or orphan.
- **F-01-08 (Low):** `state.notices` is append-only in persisted state. The 100-row cap exists only in the observation view (`src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES`); no invariant or writer bounds the stored array, so a 730-day run grows state and snapshot size monotonically.
- **F-01-09 (Low):** `FieldState.serviceCreditPostedYearIndex` is written but never read by settlement; the actual once-per-field-year guard is `fieldHistory` (`src/farmbench/engine/crop-operations.ts` lines 1494-1498, 1527-1572). The stamp is not the idempotency authority that `lat.md/state-seams.md` describes.
