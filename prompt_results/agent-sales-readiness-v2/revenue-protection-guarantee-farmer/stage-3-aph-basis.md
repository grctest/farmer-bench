# Stage 3 - APH basis

- Status: **partial**.
- Probe: no dispatcher probe; seed convention `--seed 1`.
- Design docs: [[enterprise-economics#Upkeep, insurance, and lending]], [[information-programs#Insurance]], [[validity-evidence#Coverage and methodology]].
- Symbols inspected: `insurance-engine.ts#aphYieldFromHistory` (:430-468), `#harvestYieldsBefore` (:476-498), `#createInsurancePolicy` (:277-337); `insurance.ts#insuranceToolEntries` (:360-402); `observe.ts#observeToolEntries` (:1278-1295).

## What works

- `aphYieldFromHistory(yields, options)` is a pure helper with no state or caller input: it validates `minimumYears`/`maximumYears`, rejects non-finite or negative yields, keeps the most recent `maximumYears`, backfills short histories to `minimumYears` with `replacementYield` (falling back to the last observed value), and returns the mean rounded to three decimals. A caller cannot pass a yield, a weight or a per-year override.
- `harvestYieldsBefore(state, cropId, yearIndex)` derives each prior season's yield from persisted `harvestLog` rows only, grouping bushels/acres by year and excluding the current and future years, and drops non-finite or non-positive acre rows. It reads the same records `indemnityCentsFromPolicy` treats as harvested acres, so history and settlement do not diverge.
- In `enroll_insurance`, the APH is state-derived when history exists (`insurance.ts:360-370`), else the catalog profile constant; `aphHistoryYears` records how many years were used (:399-401).

## What is broken or missing

1. **Unreachable inside the scored horizon (F70-17).** `aphYieldFromHistory` has exactly one live caller, and it runs only when `historyYields.length >= 4` (`insurance.ts:366-370`). A fresh 365-day attempt has no prior-year `harvestLog`, so `historyYields` is empty and APH is always `profile.aphBuPerAcre`. The helper's short-history backfill branch is therefore unreachable from the live caller (which requires >= 4), and the whole "APH from history" stage is dead in the benchmark's only run length.
2. **Status misreports the basis (F70-12).** `get_insurance_status` publishes `aphSource: 'rma_profile'` whenever the crop has a calibrated profile and `aphHistory: []` always (`observe.ts:1284-1286`), even after a policy was enrolled from history and carries `aphHistoryYears`. The note "APH is the catalog crop profile constant; no multi-year production history is modeled" (`observe.ts:1272`) is false once `aphHistoryYears` exists.
3. **Duplicated 4-year literal.** The `>= 4` gate in the tool duplicates `aphYieldFromHistory`'s default `minimumYears`, so changing the RMA minimum in one place silently leaves the other.

## Fix

- Publish the APH basis honestly: read `policy.aphHistoryYears` in `get_insurance_status` and set `aphSource` to `'harvest_history'` when present, `'rma_profile'` otherwise; drop the hardcoded `aphHistory: []` note.
- Export one `APH_MINIMUM_YEARS` constant from `insurance-engine.ts` and use it in both the helper default and the enroll gate.
- If multi-year APH is intended to matter in a one-year benchmark, seed opening history or allow a documented opening APH; otherwise disclose in the status and stage docs that single-year runs always use the catalog APH.
