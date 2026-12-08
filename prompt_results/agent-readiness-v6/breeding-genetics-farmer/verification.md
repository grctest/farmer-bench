# Verification

## What was verified

- `selectMatings`, `selectionIndex`, `inbreedingCoefficient`, `pedigreeInbreedingPct`,
  `resolveCalvingGenetics`, `geneticsBookValueAdjustment`, `dairyPeakYieldKgForHerd`,
  `projectHerdStructure` and `replacementPressureView` were read in
  `src/farmbench/engine/livestock-genetics.ts`.
- Caller gestation input is ignored: `gestationDays` and `sireBirthWeightKg` are echoed in
  `ignoredBreedingArgs` and gestation comes from `BREEDING_WINDOWS`
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:245-252`).
- `advancedReproductionAlerts` now includes `enablingTool`
  (`src/farmbench/engine/advanced-reproduction.ts:515-523`), resolving the prior BG-16 lead.
- Ledger caps are documented in `lat.md/livestock-systems.md#Genetics and breeding`
  (`GENETICS_LEDGER_CAP` = 400, `PEDIGREE_DEPTH_CAP` = 4, inbreeding default 6.25).

## What was not verified

- No fixed-seed 365-day dispatcher run; runtime is **not re-probed**.
- One-year profitability and whether genetic gain settles inside 365 days are **not
  established**.
- I did not run `bun test`, the check chain, a model provider or the lat CLI.

## Queries used

- `grep "gestationDays|gestation_days|breedLivestock" src/farmbench` (include `*.ts`)
- `grep "advancedReproductionAlerts" src/farmbench/engine/advanced-reproduction.ts`
- `grep "enablingTool|advancedReproductionAlerts|gestation" advanced-reproduction.ts`
- Direct reads of `lat.md/livestock-systems.md`, `src/farmbench/engine/livestock-genetics.ts`,
  `registry-livestock-husbandry.ts` (breed slice) and `advanced-reproduction.ts` (alerts).

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all gates and 4 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: not re-probed.

## Enhancement pass

Re-verified against current `src/farmbench` (read/grep only; no bash, no test run, no
dispatcher, no model provider, no lat CLI):

- BG-01 **corrected in scope**: `selectMatings` still has the `??` precedence at
  `livestock-genetics.ts:322-326`, but the live handler passes
  `inbreedingForPair` and ledger candidates have no `inbreedingPct`
  (`registry-livestock-depth.ts:995-1002`, `livestock-genetics.ts:591-601`).
  `resolveCalvingGenetics` (`:538-550`) remains affected and is called from
  `livestock-cohorts.ts:1334` and `advanced-reproduction.ts:352`.
- BG-02 **confirmed**: `livestock-genetics.ts:851` still returns base for
  `herdEpd <= 0`.
- BG-03 **confirmed**: `epdTotal` still mixes EPD units (`:739-750`); book value
  consumer at `registry-livestock-depth.ts:166-170`.
- BG-04 **confirmed**: `projectHerdStructure` ages before inserting
  replacements (`:416-429`); `replacementPressureView` uses one herd age
  (`:680-686`).
- BG-16 (prior lead, not in the findings file) **confirmed resolved**:
  `advancedReproductionAlerts` sets `enablingTool` at `advanced-reproduction.ts:522`.
- NEW-01 **added**: `maxPairs` is unbounded in schema and `selectMatings`
  throws `RangeError` on negative/non-integer values
  (`registry-livestock-depth.ts:999`, `livestock-genetics.ts:308-311`), which
  `classifyToolError` maps to `HARNESS_ERROR` (`tool-codes.ts:942-956`) and
  `shouldExcludeFromRanking` excludes (`rankability.ts:71-90`).

Grep/read queries used: `selectMatings|inbreedingForPair`; `inbreedingPct`;
`resolveCalvingGenetics`; `dairyPeakYieldKgForHerd` / `geneticsBookValueAdjustment` /
`projectHerdStructure` / `replacementPressureView` in `livestock-genetics.ts`;
`advancedReproductionAlerts`; `nextGeneticsRecordSequence`; `HERD_MOVEMENT_CAP`;
`maxPairs`; `classifyToolError`; `shouldExcludeFromRanking`; direct reads of
`registry-livestock-depth.ts` (genetics slice) and `advanced-reproduction.ts` (alerts).

Evidence classes: every enhancement-pass claim is **source-verified**; no runtime
evidence was produced. Counts: 3 confirmed / 1 corrected / 0 invalidated / 1 new.
