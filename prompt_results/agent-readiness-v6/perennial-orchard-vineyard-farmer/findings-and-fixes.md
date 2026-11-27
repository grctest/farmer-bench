# Findings and fixes — Perennial orchard/vineyard farmer

Severity-ranked, re-derived from current source. Regression scenarios are proposed, not executed.
Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F17-01 | High | 7 | The four persona profiles have `bearingAgeYears` 4 (apple), 3 (grape), 3 (peach) and 5 (cherry), while `harvestBlock` rejects `age < bearingAgeYears` and the scored horizon is one year (365 days). Arithmetic: maximum in-run age = 1, so all four are `1 < 3/4/5`; no saleable fruit lot, cash or realized harvest is possible for those blocks within the run. A one-year `strawberry` profile is the disclosed alternative, but it is not an apple/grape/peach/cherry block. | src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:36-100,#harvestBlock:477; src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries:462-463 | Product decision: keep the in-window `strawberry` option and the `noMonetizationPath`/`paybackBeyondHorizon` disclosures, or add explicit fast-bearing variants for the four named crops (or a scored multi-year run), without changing the 365-day audit horizon. | Establish strawberry, prune/thin in-window, harvest at age 1, sell the fruit lot and exit; assert positive fruit cash and correct NAV. | Establish apple/grape/peach/cherry, attempt `harvestBlock` at day 365; assert `NOT_BEARING` and `get_perennial_status.paybackBeyondHorizon === true`. |

## Re-statused prior findings

- **F17-01 — PARTIALLY ADDRESSED.** `PERENNIAL_PROFILES` now includes a one-year-bearing `strawberry` profile (perennial-blocks.ts:106-120) with a provisional catalog row, and `get_perennial_profiles` publishes `noMonetizationPath: bearingAgeYears > 1`. Apple (4), grape (3), peach (3) and cherry (5) still exceed the one-year horizon.
- **F17-02 — FIXED.** `PerennialYieldRecord.advisory` gates the biennial mean: `recordBlockYield` marks caller observations advisory (perennial-blocks.ts:454), the tool passes `advisory=true` (perennial-blocks.ts registry:382-397), and `perennialBlockFactor` filters `entry.advisory !== true` (line 729).
