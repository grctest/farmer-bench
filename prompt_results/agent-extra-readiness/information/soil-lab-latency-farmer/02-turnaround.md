# Stage 2 — Turnaround

## Question

Do `soilTestTurnaroundDays` and `addSoilTestBusinessDays` set a delayed, seed-addressed availability day?

## Intended contract

`lat.md/precision-agronomy.md#Soil testing:17-24` promises a 1–3 business-day lab turnaround before a result is usable. `lat.md/core-primitives.md#Calendar` fixes the no-leap weekday calendar used by the benchmark.

## Evidence

- **Source-verified:** `src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays:308-313` maps a finite draw in `[0,1)` to `1` (<0.25), `2` (<0.85), `3` otherwise, and throws `RangeError` outside that domain — bounded.
- **Source-verified:** the draw is `uniform(input.seed, 'agronomy.soil_test', absoluteDay, phase, 0)` at `soil-test.ts#createSoilTestRecord:381-388` — seed/day/field-and-test-id addressed through one isolated phase coordinate (`src/farmbench/core/rng.ts#uniform`).
- **Source-verified:** `src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays:316-340` advances one calendar day at a time, skipping `Saturday`/`Sunday` via `weekdayForRunDay`, and rejects non-integer/negative turns.
- **Runtime-probed:** boundary sweep `[0,.24,.25,.84,.85,.999]` → `[1,1,2,2,3,3]`; `addSoilTestBusinessDays({yearIndex:0,day:5},1)` → `{0,8}` (Friday → Monday). Seed-1 submitted test: `turnaroundBusinessDays:2`, `availableAt:{0,3}`.
- **Source-verified:** `assertSoilTestRecord:648-659` recomputes `expectedAvailableAt = addSoilTestBusinessDays(sampledAt, turnaroundBusinessDays)` and rejects a mismatched persisted date.

## Verdict

**Works.** Turnaround is bounded, seed-addressed, business-day accurate, and revalidated on persisted read. No finding at this stage.
