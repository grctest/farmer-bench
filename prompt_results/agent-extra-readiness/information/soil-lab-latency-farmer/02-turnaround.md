# Stage 2 — Turnaround

Question: do `soilTestTurnaroundDays` and `addSoilTestBusinessDays` set a delayed availability day?

## What works

- `src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays` maps a uniform draw in [0,1) to 1/2/3 days with a 25/60/15 split and rejects out-of-range draws (source-verified, lines 317–324).
- The draw is seed-addressed: `uniform(seed, 'agronomy.soil_test', absoluteDay, 'soil-test:<fieldId>:<id>', 0)` in `createSoilTestRecord` (lines ~395–404), so it is deterministic and isolated on a registered stream.
- `addSoilTestBusinessDays` skips Saturday/Sunday using `weekdayForRunDay` on the no-leap calendar and rolls the year, so a Friday + 1 lands Monday and a result never appears on a weekend (lines 326–352).
- `availableAt` is persisted on the record.

## What is broken or missing

- Nothing; the chain is live via `createSoilTestRecord` ← `soil_test`/precision-grid tools.

## Evidence

- Source-verified: `soil-test.ts` lines 317–404.
