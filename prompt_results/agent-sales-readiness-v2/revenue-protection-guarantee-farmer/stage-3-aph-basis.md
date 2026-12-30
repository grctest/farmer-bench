# Stage 3 — APH basis

## Question

Does `aphYieldFromHistory` average documented years and short histories without letting a caller inflate the guarantee?

## What works

`src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` is a pure, bounded helper. It rejects non-finite or negative yields, slices the most recent `maximumYears` (default 10), backfills to `minimumYears` (default 4) using the supplied replacement yield, and returns an acre-weighted average rounded to three decimals. `src/farmbench/engine/insurance-engine.ts#harvestYieldsBefore` derives each prior year's actual yield from `state.harvestLog`, excluding the current year and invalid entries.

The enrollment tool does not accept a caller-supplied APH as authority: the supplied `aph` is ignored and echoed in `ignoredArgs`. With four or more prior crop years, `enroll_insurance` calls `aphYieldFromHistory` and persists `aphHistoryYears`. That part of the loop is real and state-derived.

## Gaps

1. **Short histories never reach the APH helper.** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` has:

   ```ts
   const aph =
     historyYields.length >= 4
       ? aphYieldFromHistory(historyYields, {
           replacementYield: profile.aphBuPerAcre,
         })
       : profile.aphBuPerAcre;
   ```

   A farm with 1–3 documented low-yield years therefore receives the catalog APH (for example 205 bu/ac for corn) instead of a backfilled history average (for example `(50 + 50 + 50 + 205) / 4 = 88.75`). The pure helper explicitly supports this short-history case, and `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` documents that short histories are backfilled. The live caller defeats that documented rule and can inflate the guarantee relative to actual production history.
2. **Status provenance lies about that fallback.** `get_insurance_status` computes `historyYears = policy.aphHistoryYears ?? history.length` and then publishes `aphSource: 'harvest_history'` whenever `historyYears > 0`. For a 1–3 year history, `policy.aphHistoryYears` is unset, but the live history is non-empty, so the status reports history provenance for a catalog-derived APH.
3. **The defect is covered by an existing unit test as intentional behavior.** `tests/unit/engine/enh-slice-08b.test.ts` asserts that short history keeps the catalog APH. That test must be changed if the documented backfill rule is the intended contract; otherwise the documentation and status copy must stop claiming history-based short-history APH.

## Fix

In `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (enroll branch), call `aphYieldFromHistory(historyYields, { replacementYield: profile.aphBuPerAcre })` whenever `historyYields.length > 0` (and persist `aphHistoryYears` as the number of documented years, up to 10). In `src/farmbench/tools/registry/observe.ts#observeToolEntries`, derive `aphSource` from persisted `policy.aphHistoryYears` rather than the current state array. Add regression coverage in `tests/unit/engine/enh-slice-08b.test.ts` for 1–3 prior yields.

## Live caller chain

`enroll_insurance` → `harvestYieldsBefore` (`src/farmbench/engine/insurance-engine.ts#harvestYieldsBefore`) → conditional `aphYieldFromHistory` → `createInsurancePolicy`; status reads the same history in `get_insurance_status`.

## Status

- Evidence class: `source-verified` + fixed-seed probe in [verification.md](verification.md).
- Outcome: **Helper works; live short-history path and provenance reporting are broken (F-03).**

