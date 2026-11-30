# Stage 2 — Winter survival curve (winter-colony-survival farmer)

**Purpose.** Is the calibrated loss curve live and affecting colony counts?

## What works

`CALIBRATED_APIARY.winterLossPct = {min:25,max:35}` (`calibrated-livestock.ts:297-308`); `apiaryWinterSurvivors(hives)` returns the band-midpoint expectation (`calibrated-livestock.ts:327-334`; runtime probe `survivors(10) = 7`). `winterLossFraction` (`:375-392`) modulates the base with feed deficit, mite load and queen status (probe: well-fed queenright 0.313 vs neglected queenless 0.775). The day-365 Night removal loop calls `winterLossFraction` per colony and rolls seeded uniform draws to decide survivors (`bees.ts:1375-1436`), publishes `springSurvivors`, writes `winterLossAppliedYearIndex`, and emits `APIARY_WINTER_LOSS`. `source-verified` + `runtime-probed`; `lat.md/livestock.md#Apiary`.

## What is broken / missing

**OPEN F37-02 (MEDIUM) — `apiaryWinterSurvivors` is notice-only, not the settlement authority.** The calibrated expectation is referenced only at `bees.ts:1385` (the `expectedSurvivors` number in the notice) and in the notice text (`:1432`). Actual removals use per-colony `winterLossFraction` rolls (`:1387-1417`). So the published calibrated curve does not govern which colonies die; it is an advisory projection, which is also how `lat.md/livestock.md` frames projection helpers generally. `source-verified`.

## How to fix

Either make the calibrated expectation authoritative in the removal loop (e.g. scale `winterLossFraction` so the realised draw matches the band midpoint) or rename/document `apiaryWinterSurvivors` explicitly as advisory-only and link the observation field to the settlement authority used.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Calibrated band live but advisory, not removal authority. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the calibrated survivor curve is still advisory and the day-1 queen checkpoint preempts orientation.
