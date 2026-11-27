# Findings and fixes — multi-year continuity farmer

Ranked by severity. All findings are **source-verified**; no multi-year run or live model was executed. No fix was applied.

## F-1 — MEDIUM — `weatherYear` is single-year and unused; multi-year weather seam is `weatherForDay`

- Prompt cites `src/farmbench/engine/weather.ts#weatherYear` as the year-continuity seam. `weatherYear(seed)` at `weather.ts:1386-1392` loops `day = 1..365` and takes **no yearIndex**; a full-tree scan found no call sites. Active multi-year weather uses `weatherForDay` (`:1592-1610`) with `yearIndex` plus `climateRegimeForYear(seed, yearIndex)` (`:837-845`).
- Effect: an auditor calling `weatherYear` per year would regenerate the same day-1..365 path and miss regime continuity. No engine defect — citation drift.
- Fix: either extend `weatherYear(seed, yearIndex, catalog?)` to delegate to `weatherForDay` and use it in `createRun`, or correct the prompt/docs to cite `weatherForDay` and `climateRegimeForYear`. Add a test that day 366 has a distinct regime-driven weather draw.

## F-2 — LOW — mixed day-ordinal conventions across year-aware modules

- `core/calendar.ts:101` — `absoluteRunDay = yearIndex*365 + day - 1` (zero-based run day).
- `engine/crop-quality.ts:1010` — `currentOrdinal = clock.yearIndex*365 + clock.day` (one-based day).
- `engine/certifications.ts:143` — `transitionEnd = ordinal + transition_years * 365`, hard-coding the horizon instead of `DAYS_PER_CROP_YEAR`.
- Values agree internally today, but a horizon change or cross-module comparison can shift shelf-life/certification boundaries by one day at a year edge.
- Fix: export a single `cropDayOrdinal(yearIndex, day)` (the engine already has one in `water-operations.ts`) from `core/calendar.ts`, use it in `crop-quality.ts`, `certifications.ts` and `water-operations.ts`, and assert equality with `absoluteRunDay + 1` in a test.

## F-3 — INFO — no runtime verification of multi-year carry-over

- No `bun` binary on PATH, no live-model authorisation; `lat check` failed on broken `@lat.md/core` / `@lat.md/stemmer` module resolution.
- Fix: run `runScriptedFarmYears(seed, 2)` with a paused order, stored grain, perennial block and certification carried across day 365, and assert the `scripted.ts:427-433` boundary invariant plus archive hash validity.
