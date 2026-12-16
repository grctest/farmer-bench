# Stage 4 — Overdue bump

Question: let an order go overdue and confirm the priority bump stops at `OVERDUE_BUMP_CAP`.

## What works

- `src/farmbench/engine/scheduler/carry-over.ts#overdueDays` uses `absoluteRunDay(currentYearIndex, currentDay) - absoluteDueDay(order)` when the year index is supplied (lines 530–546), so overdue age survives the boundary.
- The Night bump in `src/farmbench/engine/scheduler/index.ts` (lines ~2399–2441) increments priority only while the persisted `overdueBumps < OVERDUE_BUMP_CAP` and emits a bounded notice each night; the counter is state, so it cannot reset at the boundary (source-verified).

## What works but is worth noting

- The bump is visibility only (priority +1/night up to 7), exactly as documented; the counter, not the day arithmetic, is the cap authority, which makes it boundary-proof.

## What is broken or missing

- Nothing.

## Evidence

- Source-verified: `carry-over.ts` lines 520–560; `scheduler/index.ts` lines 2395–2445.
