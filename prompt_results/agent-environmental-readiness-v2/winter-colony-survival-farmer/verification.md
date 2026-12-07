# Verification - winter colony survival

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: **not re-probed** (no model provider, dispatcher probe, `bun test`, check chain or lat CLI).

## What was verified (source-verified)

- Winter loss is a live per-colony draw using the calibrated band and modifiers
  (`src/farmbench/engine/calibrated-livestock.ts:453`, `src/farmbench/engine/bees.ts:1491`).
- `apiaryWinterSurvivors` is advisory in the notice only (`src/farmbench/engine/bees.ts:1490`).
- The day-60 (spring) and day-365 (autumn) ration assessments are called at night
  (`src/farmbench/engine/bees-winter-storage.ts:56`).
- `beeFeedTicksRemaining` drives the starvation branch
  (`src/farmbench/engine/operational-rule-helpers.ts:78`, `bees-winter-storage.ts:73`).
- Queen checkpoints are `[30,120,240]` morning (`src/farmbench/engine/bees.ts:1073`) and requeen
  sets a recovery window (`registry-livestock-bees-actions.ts:917`).
- Mite load enters winter loss (`calibrated-livestock.ts:468`) and seasonal mite growth is live
  (`src/farmbench/engine/bees.ts:1225`).
- Winter removal has no ledger posting (F37-1), verified by the absence of `postLedgerEntry` in
  the block at `src/farmbench/engine/bees.ts:1480`.

## What was not verified

- Realised survivor counts and profitability for seed 42 (runtime not probed).
- Whether a full 365-day apiary season ends NAV-positive.
- Golden/reference numbers for this scenario.

## Search queries used

- `rg apiaryWinterSurvivors|CALIBRATED_APIARY|winterLossFraction src/farmbench/engine/calibrated-livestock.ts`
- `rg queenCheckpoint|queen_failure|day === 1 src/farmbench`
- `rg beeFeedTicksRemaining|forcedTreatment... src/farmbench/engine/operational-rule-helpers.ts`
- `rg apiary|bees|colony` scoped to `src/farmbench/engine/scenario.ts`

## Evidence summary

Nine stage-doc evidence matrices (one per stage plus the index) and six findings, all
source-verified. Counts: Critical 0, High 0, Medium 3, Low 3.
