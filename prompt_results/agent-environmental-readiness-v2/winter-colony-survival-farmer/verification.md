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

## Enhancement pass

Re-verified against current source (no runtime, no bun test, no lat CLI; runtime not re-probed):

- **Re-verified:** F37-1 winter removal has no ledger posting (`bees.ts:1480-1541`, seams dropped
  at `:1832-1838`); F37-2 projection is notice-only (`calibrated-livestock.ts:405-412`,
  `bees.ts:1490`); F37-3 checkpoints are `[30,120,240]` (`bees.ts:1073`) and the stale day-1
  caveat is in the prompt notes (`prompts/environmental-prompts/37-winter-colony-survival-farmer.md:56`);
  F37-4 calendar-keyed draws (`bees.ts:1073-1095`); F37-5 day-365 night is the last tick
  (`clock.ts:122-130`); F37-6 hard-coded feed threshold (`bees.ts:924-934`).
- **Corrections to fixes:** F37-1's write-off double-counted the syrup reserve because
  `valueCents` already includes it (`bees.ts:1448-1454`) and establishment books
  `hive_value_cents` (`registry-livestock-bees.ts:318-334`).
- **New:** NEW-01, a colony established on day 365 is winter-drawn the same night.
- **Could not be verified:** realised survivor counts and profitability for seed 42 (runtime not
  re-probed).

Queries used: `winterLossAppliedYearIndex|springSurvivors|APIARY_WINTER_LOSS`;
`apiaryWinterSurvivors|winterLossFraction|CALIBRATED_APIARY`; `queenCheckpoint`;
`beeFeedTicksRemaining`; reads of `bees.ts:900-1600,1812-2011`, `calibrated-livestock.ts:370-489`,
`operational-rule-helpers.ts:50-92`, `clock.ts`, `scenario.ts:770-799`,
`registry-livestock-bees.ts:250-352`, `registry-livestock-bees-actions.ts:330-431`.

Evidence classes: 7 source-verified findings (6 original + 1 new), 0 runtime-probed, 0
committed-artifact, 0 historical. Summary: confirmed 6, corrected 0, invalidated 0, new 1.
