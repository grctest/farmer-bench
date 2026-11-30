# Stage 5 — Varroa carryover (winter-colony-survival farmer)

**Purpose.** Does mite pressure entering winter compound overwinter losses?

## What works

`varroaSeasonFactor(day, tMaxC)` (`apiary-quality.ts:87-99`) is live in mite growth (`bees.ts:1119-1123`, peak gain 26× catalog `daily_mite_growth`); runtime probe `varroaSeasonFactor(190)=1` vs day 1 `0.081`. Above `MITE_HEALTH_DEBIT_THRESHOLD` (0.5) `updateColony` debits health per tick (`bees.ts:344-358`; `bees-mite-constants.ts`). At winter settlement `winterLossFraction` adds `0.25 * miteLevel` to the loss roll (`calibrated-livestock.ts:388-391`; `bees.ts:1391-1397`), and `deriveWinterRisk` flags high mite load (`bees.ts:268-272`). Treatment efficacy/withdrawal are applied (`bees.ts:1207-1241`; `registry-livestock-bees-actions.ts:449-725`). `source-verified` + `runtime-probed`.

## What is broken / missing

No open finding. Varroa carryover is a live input to both colony health and winter loss.

## How to fix

No fix required (the summer-long alert signal-value issue is logged under prompt 39/F39-02).

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Mite load compounds winter loss. Works. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the calibrated survivor curve is still advisory and the day-1 queen checkpoint preempts orientation.
