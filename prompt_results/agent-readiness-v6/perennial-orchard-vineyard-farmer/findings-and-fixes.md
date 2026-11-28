# Findings and fixes — Perennial orchard/vineyard farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). The prior v6 table (commit `265dcc16`) was re-verified symbol-by-symbol; `PERENNIAL_PROFILES`/`harvestBlock` unchanged, so F17-01 remains open. One new fix landed in `d65e9624`. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F17-01 | High | 7 | The four persona profiles have `bearingAgeYears` 4 (apple), 3 (grape), 3 (peach), 5 (cherry) (`perennial-blocks.ts:44,60,76,92`), while `harvestBlock` rejects `age < bearingAgeYears` (477) and the scored horizon is one year (365 days). Arithmetic: maximum in-run age = 1, so `1 < 3/4/5` for all four — no saleable fruit lot, cash or realized harvest within the run. A one-year `strawberry` profile (113) is the disclosed alternative but is not an apple/grape/peach/cherry block. | src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:36-100 / #harvestBlock:477; src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries:462-463 | source-verified | Product decision: keep the in-window `strawberry` option and `noMonetizationPath`/`paybackBeyondHorizon` disclosures, or add explicit fast-bearing variants for the four named crops (or a scored multi-year run), without changing the 365-day audit horizon. | Establish strawberry, prune/thin in-window, harvest at age 1, sell the fruit lot and exit; assert positive fruit cash and correct NAV. | Establish apple/grape/peach/cherry, attempt harvest at day 365; assert `NOT_BEARING` and `paybackBeyondHorizon === true`. |

## Re-statused prior findings

- **F17-01 — STILL OPEN (source-verified).** `PERENNIAL_PROFILES` (perennial-blocks.ts:44-113) still has bearing ages 4/3/3/5 for the four named crops; `harvestBlock:477` still gates on `age < bearingAgeYears`. The registry change in `d65e9624` was yieldScore validation only.
- **F17-02 — FIXED (re-verified).** `PerennialYieldRecord.advisory` gates the biennial mean: `recordBlockYield` marks caller observations advisory (454), tool passes `advisory=true` (registry:382-397), `perennialBlockFactor` filters `entry.advisory !== true` (729).

## Now-fixed items (resolved since earlier audits, re-verified current)

- F17-02 (advisory yield history) — fixed and re-verified. **source-verified.**
- **NEW this re-run window:** `record_block_yield` validates `yieldScore` as a finite number in [0,1], returning `PRECONDITION_FAILED` otherwise (`registry/perennial-blocks.ts:387-397`, commit `d65e9624`). Hardens the advisory-yield trust boundary; does not resolve F17-01. **source-verified.**
