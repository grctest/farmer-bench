# Verification - year boundary and multi-season memory

## Source-derived checks performed
- Read `src/farmbench/engine/soil-grading.ts` (carryover ids and math) 85-214; `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` 2770-2824.
- Read `src/farmbench/engine/waste-system.ts` collection/licability paths (1-150, 440-590); grepped `lastCollectionDay`/`lastCollectionYearIndex` readers across the tree.
- Read `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` 1440-1505.
- Read `src/farmbench/engine/soil.ts#advanceWeedSeedbank`/`#decayHerbicideCarryover` 1250-1379.
- Read `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` 320-389.
- Read `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` 560-679.
- Confirmed `NoticeState.yearIndex` (`src/farmbench/engine/state/record-state.ts`) and `FieldState.serviceCreditPostedYearIndex` (`src/farmbench/engine/state/field-state.ts`).

## Replay / year-boundary assertions
- State is canonical and snapshots re-verify: no day-365 reset of fields, lots, herds, standing or ledger.
- Deep compaction persists but its documented decay is not settled (F-06-01).
- Waste collection record persists but is unread across the boundary (F-06-02).
- Herd episode rows persist but are bound to a retired herd id after replacement (F-06-03).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- No 730-day continuation was executed; carryover claims are source-derived.
