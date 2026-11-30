# Stage 5 — Colony impact (mite-seasonality farmer)

**Purpose.** Do uncontrolled mites weaken colonies, reduce honey gain and raise winter loss?

## What works

Above `MITE_HEALTH_DEBIT_THRESHOLD` (0.5), `updateColony` debits `MITE_HEALTH_DEBIT_PER_TICK=0.5` health per tick (`bees.ts:63,352-358`); lower health reduces `nectarFlow` via the health factor (`:338-343`). Mite load raises `winterLossFraction` by `0.25 * miteLevel` (`calibrated-livestock.ts:388-391`; `bees.ts:1391-1397`) and feeds `deriveWinterRisk` (`bees.ts:262-273`). Seasonal peak growth can push an untreated colony past the damage gate (stage 2). `source-verified` + `runtime-probed`.

## What is broken / missing

No open finding. Colony/honey/winter impact is live. The alert signal-value issue (F39-02) is the perception caveat.

## How to fix

Apply the F39-02 alert fix so the agent is warned by actual mite pressure rather than the season alone.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Mites weaken colonies, honey and winter loss. Works. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the mite alert still fires all summer at any load and the quality tool omits seasonality.
