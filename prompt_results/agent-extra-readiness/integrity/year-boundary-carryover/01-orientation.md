# Stage 1 — Orientation

Question: list the TTL, overdue-bump cap, machine-hold days and calendar-keyed lifecycle records to track.

## What works

- `src/farmbench/engine/scheduler/carry-over.ts` publishes `MACHINE_HOLD_DAYS = 5` (line 87), `AUTO_CANCEL_PAUSED_DAYS = 21` (line 90), `OVERDUE_AUTO_CANCEL_DAYS = 21` (line 108) and `OVERDUE_BUMP_CAP = 7` (line 117) (source-verified).
- Calendar-keyed lifecycle records include ecosystem markets, options, land auctions, rent renegotiations and negotiations in `src/farmbench/engine/financial-lifecycle.ts`.
- `src/farmbench/core/calendar.ts#absoluteRunDay` is the zero-based monotonic coordinate used for aging.

## What is broken or missing

- Nothing at orientation; the constants are explicit and documented in `lat.md/scheduler.md#Carry-over and resume`.

## Evidence

- Source-verified: `carry-over.ts` lines 80–120; `financial-lifecycle.ts`.
