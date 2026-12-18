# Stage 2 — Turnaround

Question: do `soilTestTurnaroundDays` and `addSoilTestBusinessDays` set a delayed availability day?

## Documented contract

`lat.md/precision-agronomy.md#Soil testing`: turnaround is seeded and discrete — a uniform draw mapped to 1/2/3 business days on a 25/60/15 split — and `addSoilTestBusinessDays` skips weekends on the no-leap calendar so a result never appears on a Saturday. `lat.md/core-primitives.md#Calendar` supplies the fixed Monday-first weekday arithmetic.

## Live caller chain

- `src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays` (lines 318–323) maps a finite draw in `[0,1)`: `< 0.25 → 1`, `< 0.85 → 2`, else `3`, and rejects out-of-range draws.
- Its **only** live caller is `createSoilTestRecord` (line 398). The draw is produced at lines 391–397:
  `uniform(seed, 'agronomy.soil_test', absoluteDay, 'soil-test:<fieldId>:<id>', 0)`.
  It is bounded (uniform returns `[0,1)` by contract), seed-addressed, day-addressed and phase-addressed on the registered `agronomy.soil_test` stream; the test id encodes field, year/day and sequence, so repeated tests get distinct draws.
- `src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays` (lines 326–350) walks forward from `sampledAt`, increments the no-leap day/year, and decrements `remaining` only when `weekdayForRunDay(day, yearIndex)` (`src/farmbench/core/calendar.ts` lines 152–162) is neither Saturday nor Sunday.
- Live callers: `createSoilTestRecord` (line 399, persisting `availableAt` at line 420) and `assertSoilTestRecord` (line 736), which recomputes the expected availability and rejects any record whose persisted `availableAt` differs (lines 740–747).
- Upstream entry: `src/farmbench/tools/registry/field-work.ts#soil_test` calls `createSoilTestRecord` at line 1155 and publishes `turnaroundBusinessDays` / `availableAt` / `resultAvailable` in its result data (lines 1350–1354).

## What works (source-verified)

- The draw is genuinely delayed: `addSoilTestBusinessDays` always advances at least one calendar day for a 1–3 business-day turnaround, so `availableAt > sampledAt` for every submitted test.
- Weekend skipping is implemented on the benchmark's own calendar, not host `Date`; year rollover is handled inside the loop (lines 340–343).
- The availability date is persisted and invariant-checked, so it cannot be silently rewritten without failing state validation.

## What is broken or missing

- None found on the live turnaround chain. The turnaround distribution, stream address and business-day gate all match the documented contract.
- Note (not a defect): shipping, receipt cutoffs, lab holidays and seasonal closures are explicitly not modeled and are disclosed in `get_soil_report` via `turnaroundLimitations` (`observe.ts` line 1072–1073).

No runtime probe was run; conclusions are source-verified.
