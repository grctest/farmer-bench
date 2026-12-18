# Stage 2 - APH authority

Does `aphYieldFromHistory` average the documented years and backfill short histories, and can a caller-supplied yield inflate the guarantee?

## The authority chain

1. `src/farmbench/tools/registry/insurance.ts#enroll_insurance` (lines 360-370) reads `harvestYieldsBefore(state, crop, state.clock.yearIndex)`.
2. `src/farmbench/engine/insurance-engine.ts#harvestYieldsBefore` (lines 476-498) groups `state.harvestLog` by year, ignores entries for the current or future year, ignores non-positive acres and negative bushels, and returns bushels/acres sorted by year.
3. If and only if there are at least 4 years, `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` (lines 430-468) averages the most recent 10 (default max), backfilling to the 4-year minimum with `replacementYield ?? last observed yield`, rounded to three decimals.
4. `src/farmbench/tools/registry/insurance.ts#enroll_insurance` passes the calibrated profile APH as `replacementYield` and stamps `aphHistoryYears = min(years, 10)`.
5. `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` (lines 277-337) stores the resulting `aph` on the policy; `insuranceGuaranteeCentsPerAcre` (lines 352-358) is the single read of `aph × coverageLevel × projectedPriceCents`.

## What works

- **Caller yield cannot inflate the guarantee.** `enroll_insurance` filters `aph`, `projectedPriceCents`, `premiumRate` and `subsidyPct` into `ignoredArgs` (lines 340-345) and never reads them. The `aphYieldFromHistory` call receives only state-derived yields plus the catalog replacement. The APH unit test (`tests/unit/engine/enh-slice-08b.test.ts`, not run here) confirms a caller `aph: 1` is ignored and the year-6 history yields 130.
- **The function itself is honest.** It rejects non-finite/negative yields, non-integer year bounds, and an empty history without a replacement; it slices the most recent window; it backfills only up to the minimum; it rounds once. `harvestYieldsBefore` is the only producer of its input on the live path, and it reads persisted harvest records only.
- **Current-year and future yields are excluded** (`entry.yearIndex >= yearIndex`), so a great current harvest cannot raise this year's guarantee.

## What is broken or missing for an AI agent

### S2-1 - The history path is unreachable in a 365-day scored run (Medium)

The benchmark horizon is one crop year: `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` is 365, and a scored attempt starts from `createRun` with no prior `harvestLog` (the opening state is built by `src/farmbench/engine/scenario.ts#buildStartingState`, which seeds no harvest records; harvest entries are only appended by `src/farmbench/engine/crop-completion*.ts`).

`enroll_insurance` requires `historyYields.length >= 4` before calling `aphYieldFromHistory`; with zero prior years the length is 0, so every policy in every scored attempt gets `profile.aphBuPerAcre` and never stamps `aphHistoryYears`. The APH-history tests reach it only by injecting `harvestLog` entries into a synthetic year-6 clock (`tests/unit/engine/enh-slice-08b.test.ts#insurance slice 2: APH from harvest history`). The stage's core capability therefore exists but is dead in the actual benchmark, and the status note in S1-1 reflects that accidental reality while contradicting the code's own intent.

**Fix:** call `aphYieldFromHistory(historyYields, { replacementYield: profile.aphBuPerAcre })` for every non-empty history (the function already backfills to four years), so a 1-3 year history is averaged with the published replacement rather than discarded; publish the basis (`catalog_profile` vs `harvest_history_backfilled`) on the policy and in status. If a four-year floor is deliberate RMA practice, document it as such and make the status say "no prior history in a 365-day attempt" instead of "no multi-year history is modeled".

### S2-2 - The documented backfill branch is dead from the tool surface (Low)

`aphYieldFromHistory`'s `while (filled.length < minimumYears)` loop is unreachable from `enroll_insurance` because the caller pre-filters to `< 4` years and falls back to the profile. Only direct unit callers exercise it (`tests/unit/engine/extended-systems-acceptance.test.ts`). That means the backfill semantics - especially `replacementYield ?? recent[recent.length - 1]` - have no integration coverage on the agent path.

**Fix:** either route short histories through the function (S2-1) or remove the unused branch and document that the profile is the sole short-history authority. Do not leave both.

### S2-3 - APH is farm-wide per crop, not policy- or field-scoped (Low)

`harvestYieldsBefore(state, crop, yearIndex)` averages every field's harvest for that crop. Two policies for the same crop (allowed, see Stage 5) share the same APH, and a policy covering field A is priced with field B's yield history. RMA APH is normally per unit/enterprise; if the policy declares `fields`, its history should come from those fields.

**Fix:** when `policy.fields` is non-empty, filter harvest records to those fields; otherwise keep farm-wide enterprise averaging and label it `enterprise`.

## Verdict for this stage

The per-acre guarantee is authority-bound: no caller value reaches `aph`. The stage is still only partially functional because the history authority never runs in the one-year benchmark and the orientation surface denies it exists. The acreage multiplier that turns the per-acre guarantee into a total is a different story and is covered in Stage 5.
