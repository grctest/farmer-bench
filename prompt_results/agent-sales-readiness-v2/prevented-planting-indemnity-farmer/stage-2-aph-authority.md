# Stage 2 — APH authority

Does `aphYieldFromHistory` average the documented years and backfill short histories,
with a caller yield unable to inflate the guarantee?

## Docs anchor

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — "`aphYieldFromHistory`
  averages the most recent 4–10 crop years, backfilling short histories with a replacement yield".
- `lat.md/information-programs.md#Insurance` — `enroll_insurance` derives APH from `RMA_CROP_PROFILES`.

## Source authority

- `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory`,
  `#APH_MINIMUM_YEARS` (4), `#APH_MAXIMUM_YEARS` (10), `#harvestYieldsBefore`,
  `#insuranceGuaranteeCentsPerAcre`.
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` — `enroll_insurance`.
- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` (`aphBuPerAcre` 205 for corn).

## What works

- **Window and backfill.** `aphYieldFromHistory` slices `yields.slice(-maximumYears)`, rejects
  non-finite / negative yields, returns `replacementYield` for an empty history (or throws when
  none is supplied), and while `filled.length < minimumYears` backfills with
  `replacementYield ?? lastYield`. Probe:
  - `[200,195,190,205]` → `197.5`
  - `[200,195]` + `replacementYield 190` → `193.75`
  - `[]` + `replacementYield 205` → `205`
- **History comes only from harvest state.** `harvestYieldsBefore(state, crop, yearIndex)` groups
  `state.harvestLog` by `yearIndex < current`, sums bushels/acres per year, and ignores
  non-positive acres. Current-year harvests cannot enter the average.
- **A caller cannot inflate the guarantee.** In `enroll_insurance`, the `aph`,
  `projectedPriceCents`, `premiumRate` and `subsidyPct` arguments are read only to populate
  `ignoredArgs`; the policy is built from `historyYields`/the profile and from
  `RMA_CROP_PROFILES`. `claim_prevented_planting` likewise ignores caller `guaranteeCentsPerAcre`
  and `factor` (probe: both echoed in `ignoredArgs`, indemnity unchanged at `833448`).
- **Guarantee is derived, not stored by the caller.**
  `insuranceGuaranteeCentsPerAcre = round(aph * coverageLevel * projectedPriceCents)`
  → `75,768` c/acre for corn at 80% (probe).

## What is broken or missing

1. **The backfill branch is unreachable through the tool.** `enroll_insurance` only calls
   `aphYieldFromHistory` when `historyYields.length >= 4`; with 1–3 years it jumps straight to
   `profile.aphBuPerAcre` (205 for corn) and records no `aphHistoryYears`. The documented
   "backfill short histories with a replacement yield" behaviour therefore exists only in the
   pure helper (and in direct tests), not in the live enrollment. (finding F5, Low)
2. **No APH in year 0.** A fresh 365-day run has no prior harvests, so the entire APH-history promise
   is unobservable in a single-season run: `aphSource: 'rma_profile'`, `aphHistoryYears: 0`.
3. **No yield cap or olympic average.** `aphYieldFromHistory` is a plain mean of per-year yields.
   In a multi-year run a single high-yield year (few acres, high bushels in `harvestLog`) pulls the
   mean up with no ceiling, unlike the FSA side which uses `programs.ts#olympicAverageYield`.
   Caller arguments cannot reach it, but state-side outliers can.
4. **Entry is year-gated.** `harvestYieldsBefore` accepts any `yearIndex < current`; nothing
   normalizes or bounds the per-year yield against the crop's potential.

## Fixes

- Route `1..3`-year histories through
  `aphYieldFromHistory(historyYields, { replacementYield: profile.aphBuPerAcre })` so the
  documented backfill actually runs, or state the RMA four-year rule explicitly and remove the
  backfill claim from the doc.
- Consider an olympic-average or a potential-yield cap in `aphYieldFromHistory` so a state-side
  outlier cannot inflate a future guarantee.
