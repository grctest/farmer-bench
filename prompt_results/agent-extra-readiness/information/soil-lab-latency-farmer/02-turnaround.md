# Stage 2 — Turnaround

## Question

Do `soilTestTurnaroundDays` and `addSoilTestBusinessDays` set a delayed, bounded, seed-addressed availability day?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Soil testing:17` names these two helpers as the gate for result availability. `lat.md/design-decisions.md#Determinism first:7-11` requires every stochastic path to be seed-addressed; `lat.md/core-primitives.md#Calendar:25-29` fixes the 365-day, no-leap calendar that weekday math must respect.

## What works

- `soilTestTurnaroundDays` (`src/farmbench/engine/soil-test.ts:300-305`) maps a draw in `[0,1)` to the 25/60/15 distribution over 1/2/3 days and rejects out-of-range draws. `P6`: `0→1, 0.24→1, 0.25→2, 0.84→2, 0.85→3, 0.999→3`.
- The draw is seed-addressed and phase-addressed: `uniform(input.seed, 'agronomy.soil_test', absoluteDay, phase, 0)` at `soil-test.ts:373-379`. `P6`: seeds 1–5 yield turnarounds `2,1,1,2,3` at the same field/day; seed 1 reran to the same `2`.
- `addSoilTestBusinessDays` (`:308-332`) skips Saturday and Sunday using `weekdayForRunDay`, crossing years at day 365. `P6`: day 5 is Friday; +1 business day → day 8 (Monday), +3 → day 10.
- The handler persists `availableAt` and `turnaroundBusinessDays` on the record (`:381-384, 402-403`) and echoes them in the tool result (`field-work.ts:847-848`). `P1`: seed 1, sampled `{0,1}` → `turnaroundBusinessDays:2`, `availableAt:{0,3}`.

## What is broken or missing for an AI agent

- No functional defect in the turnaround computation itself; the helpers are live: `createSoilTestRecord` calls both (`:380-384`), and `assertSoilTestRecord` recomputes `availableAt` to validate persisted records (`:640-651`).
- Agent-facing gap: the tool result reports `availableAt` as a bare `{yearIndex, day}` and `turnaroundBusinessDays`, but does not surface the sampled weekday or the next business day in clock terms. An agent polling by day must infer that day 2 (Tuesday) is still pending; `P1` confirmed the report simply says `status:'pending'` until day 3.

## Fix

1. Include a human/agent-readable `availableOnWeekday` and the count of skipped weekend days in the `soil_test` result, derived from the same `weekdayForRunDay` call used by `addSoilTestBusinessDays`.
2. Add the seed-1 turnaround vector (`2,1,1,2,3` for seeds 1–5) as a property test so the bounded draw and business-day math stay pinned.

## Evidence citations

`src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays:299-305`, `#addSoilTestBusinessDays:307-332`, `#createSoilTestRecord:373-384`, `#assertSoilTestRecord:640-651`; `P1` fields `turnaroundBusinessDays`, `availableAt`; `P6` full output.
