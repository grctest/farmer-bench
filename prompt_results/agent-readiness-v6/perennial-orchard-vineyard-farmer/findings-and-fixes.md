# Findings and fixes — Perennial orchard / vineyard farmer (re-run)

**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28). The prior table (`265dcc16`, re-run `b22a8a34`) was re-verified symbol-by-symbol; **the open gap still reproduces**. Regression scenarios are **proposed, not executed**. Evidence **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F17-01 | High | 7 | The four persona profiles have `bearingAgeYears` 4 (apple), 3 (grape), 3 (peach), 5 (cherry) (`perennial-blocks.ts:44,60,76,92`), while `harvestBlock` rejects `age < bearingAgeYears` (477) and the scored horizon is one year. Arithmetic: maximum in-run age = 1, so `1 < 3/4/5` for all four — no saleable fruit lot, cash or realized harvest within the run. `strawberry` (113, bearing 1) is the disclosed alternative but is not an apple/grape/peach/cherry block. | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:36-115` / `#harvestBlock:463-477`; `src/farmbench/tools/registry/perennial-blocks.ts:461-497` (`paybackBeyondHorizon`/`noMonetizationPath` disclosures) | source-verified (arithmetic) | Product decision: keep the in-window `strawberry` option and `noMonetizationPath`/`paybackBeyondHorizon` disclosures, or add fast-bearing variants for the four named crops (or a scored multi-year run), without changing the 365-day audit horizon. | Establish strawberry, prune/thin in-window, harvest at age 1, sell the fruit lot and exit; assert positive fruit cash and correct NAV. | Establish apple/grape/peach/cherry, attempt harvest at day 365; assert `NOT_BEARING` and `paybackBeyondHorizon === true`. |

## Re-statused prior findings

- **F17-01 — STILL OPEN (source-verified).** `PERENNIAL_PROFILES` (44-113) still has bearing ages 4/3/3/5 for the named crops; `harvestBlock:477` still gates on `age < bearingAgeYears`. The only source change to this file since the prior audit did not touch bearing ages or harvest.
- **F17-02 — FIXED (re-verified).** `PerennialYieldRecord.advisory` gates the biennial mean: `recordBlockYield` marks caller observations advisory (454), tool passes `advisory=true` (`registry/perennial-blocks.ts:397-429`), `perennialBlockFactor` filters `entry.advisory !== true` (729).

## Now-fixed items (resolved since earlier audits, re-verified current)

- F17-02 (advisory yield history) — fixed and re-verified. **source-verified.**
- `record_block_yield` validates `yieldScore` finite in [0,1] returning `PRECONDITION_FAILED` (`registry/perennial-blocks.ts:406-415`) — re-verified hardening, not a finding closure. **source-verified.**
- No previously-open finding was resolved by commits after the prior audit. **source-verified.**
