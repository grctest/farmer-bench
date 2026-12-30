# Stage 2 — Turnaround

## Contract from the docs

- `soilTestTurnaroundDays` maps a uniform draw to 1/2/3 business days on a
  25/60/15 split.
- `addSoilTestBusinessDays` skips weekends on the benchmark no-leap calendar so a
  result never appears on a Saturday.
- `createSoilTestRecord` stores `availableAt`; `assertSoilTestRecord` re-derives
  it and rejects an inconsistent record.

## Code path verified (live-caller chain)

- `createSoilTestRecord` (`src/farmbench/engine/soil-test.ts:355`) draws
  `uniform(seed, 'agronomy.soil_test', absoluteDay, phase, 0)` where
  `phase = soil-test:<fieldId>:<id>`, then calls `soilTestTurnaroundDays`
  (`:320`) and `addSoilTestBusinessDays` (`:328`).
- `soilTestTurnaroundDays` is bounded to `1 | 2 | 3` and throws outside `[0, 1)`.
- `addSoilTestBusinessDays` loops one calendar day at a time and decrements
  `remaining` only on weekdays, rolling over year 365 → (year + 1, day 1).
- `soil_test` (`src/farmbench/tools/registry/field-work.ts:1072`) exposes both
  `turnaroundBusinessDays` and `availableAt` in the response and persists the
  same record.

## What works (seed 1 runtime evidence)

`probes/probe-01-sampling-turnaround.seed1.out`:

- Boundary mapping: draw `0` → 1, `0.2499` → 1, `0.25` → 2, `0.8499` → 2,
  `0.85` → 3, `0.999` → 3. Draws `-0.1` and `1` throw
  `soil-test turnaround draw must be in [0, 1)`.
- Business-day calendar on the seed-1 run:
  - day 3 (Wed) + 1 → day 4 (Thu)
  - day 3 (Wed) + 2 → day 5 (Fri)
  - day 3 (Wed) + 3 → day 8 (Mon) — weekend skipped
  - day 5 (Fri) + 1 → day 8 (Mon)
- Seed-1 day-1 `soil_test` produced `turnaroundBusinessDays: 2` and
  `availableAt: { yearIndex: 0, day: 3 }` (Wednesday), which is a business day.
- The draw is seed-addressed and deterministic for a given
  `(seed, day, fieldId, testId)`; different ids/seeds change the draw (e.g.
  seeds 1–10 on day 1 with a fixed id give 1/2-day splits), so the turnaround
  is genuinely seeded rather than fixed.

## What is broken or missing

No defect found in the turnaround calculation, the weekend skip, or the
persistence of `availableAt`. Two limitations worth noting:

- Turnaround is keyed by the generated `testId` (which includes the count of
  prior tests), so re-submitting a test on the same day yields a fresh draw.
  That is reasonable, but means an agent cannot request or predict a fast
  turnaround.
- Shipping, lab holidays, and receipt cutoffs are explicitly unmodeled
  (`turnaroundLimitations` in `get_soil_report`), so the only delay is the
  seeded 1–3 business-day window.

## Fixes

None required for the core contract. If agents need deterministic planning,
export a `get_soil_turnaround_quote` read that reports the seeded draw for the
next submission without charging, or document that the draw is id-derived.
