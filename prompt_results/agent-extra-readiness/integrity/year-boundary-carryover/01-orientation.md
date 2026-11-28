# Stage 1 — Orientation

From `lat.md/scheduler.md#Carry-over and resume`, `lat.md/finance-night.md#Lifecycle and household` and `lat.md/core-primitives.md#Calendar`, track these values:

- `AUTO_CANCEL_PAUSED_DAYS = 21` — `src/farmbench/engine/scheduler/carry-over.ts:30`; cancel predicate at `:40` (`daysPaused >= cap`).
- `OVERDUE_BUMP_CAP = 7` — `carry-over.ts:57`.
- `MACHINE_HOLD_DAYS = 5` — `carry-over.ts:27`; `isStale` uses strict `> 5` (`:288`), so exactly 5 days is still held.
- Calendar-keyed lifecycles — `financialLifecyclesNight` (`src/farmbench/engine/finance/lifecycle-night.ts`), live via `finance-system.ts:119`.

**What works (`source-verified`).** `src/farmbench/core/calendar.ts#absoluteRunDay` (`:94`) gives monotonic run-day keys; all live carryover callers pass `clock.yearIndex`.

**What is broken/missing (`source-verified`).** `buildObservation` (`observe.ts#buildObservation`) has no `pausedDays`, `overdueBumps`, `machineHoldRemainingDays` or resume-telemetry field — the persona cannot diff carryover state across day 365 (F1).

**Fix.** Add a `carryover` observation block. See F1 in `findings-and-fixes.md`.
