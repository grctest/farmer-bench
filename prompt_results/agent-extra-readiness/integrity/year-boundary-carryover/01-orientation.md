# Stage 1 — Orientation

**Design claim.** `lat.md/scheduler.md#Carry-over and resume`: `MACHINE_HOLD_DAYS` 5, `AUTO_CANCEL_PAUSED_DAYS` 21, `OVERDUE_BUMP_CAP` 7; `lat.md/core-primitives.md#Calendar`: `absoluteRunDay` is the single zero-based cross-year coordinate; `lat.md/finance-night.md#Lifecycle and household`: `financialLifecyclesNight` carries calendar-keyed records.

**Source-verified constants and keys.**
- `src/farmbench/engine/scheduler/carry-over.ts:27` `MACHINE_HOLD_DAYS = 5`; `:30` `AUTO_CANCEL_PAUSED_DAYS = 21`; `:48` `OVERDUE_AUTO_CANCEL_DAYS = 21`; `:57` `OVERDUE_BUMP_CAP = 7`; `:39-41` `isPastAutoCancelThreshold(days) => days >= 21`.
- `src/farmbench/core/calendar.ts:94-102` `absoluteRunDay(yearIndex, day)` validates year ≥ 0 and day 1..365, returns `yearIndex * 365 + day - 1`; `DAYS_PER_CROP_YEAR = 365` (`:12`), `PHASES_PER_DAY = 4` (`:21`), `TICKS_PER_CROP_YEAR = 1460` (`:30`).
- Lifecycle records carry explicit `{yearIndex, day}` expiry fields (`options.ts#optionExpired:443-452`, `ecosystem-markets.ts#ecosystemRecordExpired:434-446`).
- State fields: `WorkOrderState.pausedDay/pausedYearIndex`, `dueDay/dueYearIndex`, `overdueBumps` (used throughout `carry-over.ts` and `scheduler/index.ts:1891-1991`).

**What works.** Every tracked value is an explicit persisted field with a published constant; no hidden wall-clock dependency.

**What is broken/missing.** `buildObservation` (`observe.ts:2280`) does not expose remaining paused days, machine-hold days, overdue bump count/cap, or lifecycle expiry dates. The agent must infer them from raw `workOrders` if those fields are present in the view at all (no dedicated `carryover` block exists). A grep of `observe.ts` finds no `pausedDays`/`overdueBumps`/`resumeTelemetry` fields.

**Fix.** Add a `carryover` view to `Observation` with per-order `{pausedDays, machineHoldRemainingDays, overdueDays, overdueBumps, cap: OVERDUE_BUMP_CAP, windowOpen}` computed with `clock.yearIndex`.

**Evidence class:** source-verified. No runtime probe run.
