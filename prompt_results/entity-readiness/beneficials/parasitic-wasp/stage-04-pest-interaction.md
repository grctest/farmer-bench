# Stage 4 — Pest interaction

**Verdict: Functional in source, but the effect is narrow (stage-gated) and
heavily attenuated; not runtime-probed.**

## What the release changes

| Check | Evidence | Class |
|---|---|---|
| Release lowers the corn_rootworm suppression factor | `beneficialSuppression(field,'corn_rootworm',clock)` = 0.6 while the release is active (`beneficials.ts:489`) | `source-verified` |
| It enters the field's pest quality | `fieldPestQuality` receives the factor (`agronomy.ts:1750` path; `:2269` zone path) and `withBeneficials` raises quality from defensively lowered values | `source-verified` |
| It changes a persisted production variable | `pestQ` is written to `cropQuality.pestQuality` (`agronomy.ts:2066`) and `seasonQualityIndex` folds it into `stand.cumulativeQuality` (`phenology.ts:867`, `:1078`) | `source-verified` |
| It changes harvested yield | `applyHarvestCompletion` computes `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion-harvest.ts:754`), so cumulative quality scales the lot quantity | `source-verified` |
| It can change grade | test weight is derived from `cumulativeQuality` (`crop-quality.ts:2938`); corn's grain grade impact is discrete and small | `source-verified` |
| Per-field isolation | `fieldPestSuppression` reads only the passed `field.beneficials`; a second field with no release retains factor 1 and is a valid control in source | `source-verified` |
| Stage filter can neutralise it | `corn_rootworm.susceptibleStages` is `['emergence','vegetative']` (`pests.ts:352`); `profileForCropState` (`pests.ts:517`) skips the profile outside those stages, and `pestProfileIdsForPressure` (`pests.ts:627`) does the same. A release made after the vegetative stage is paid but produces no settlement suppression (PW-02) | `source-verified` |

## Source-derived effect size (not runtime-probed)

- Corn ceiling: 220 bu/ac × 460 ¢/bu = 101,200 ¢/ac
  (`src/farmbench/catalog/data/crops/corn.json`).
- `corn_rootworm.maxYieldLossPct` = 0.25, so `pestQualityFloor` = 0.75
  (`pests.ts:287`).
- A 0.4-efficacy release moves the daily pest quality from 0.75 to
  0.85 (absolute +0.10) only while the 25-day window is inside the susceptible
  stages.
- Corn's daily-quality sensitivity for pest quality is 0.15
  (`CROP_STRESS_WEIGHTS.corn`, `phenology.ts`), and `seasonQualityIndex`
  applies the sensitivity to the season mean of pest quality. Over a ~142-day
  corn season (catalog GDD to maturity 1425), a 25-day improvement of 0.10
  raises the pest mean by at most `0.10 × 25 / 142 ≈ 0.0176`, which raises
  `cumulativeQuality` by roughly `(0.8176 / 0.80)^0.15 - 1 ≈ 0.33%`.
- That is at most ~0.33% of the 220 bu/ac ceiling ≈ 0.73 bu/ac ≈ 336 ¢/ac of
  gross yield benefit for a 2,600 ¢/ac release.

The qualitative direction is correct: the release reduces the relevant pest
pressure and improves harvested quality/yield in source. The magnitude is
small (see PW-03), and the check that a control field is unaffected is
structural rather than runtime-verified.

## Two-field control (source-level)

Field A with an active `parasitic_wasp` release has `fieldPestSuppression`
0.6 and a higher `pestQ`; field B with the same crop and weather but no release
has `fieldPestSuppression` 1 and relies only on the base pressure. The harvest
paths are per-field, so the quality difference follows the release, not field
order. No fixed-seed two-field run was executed.

## Outcome

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass in source |
| Effective | partial — real but attenuated; stage-blind acceptance (PW-02) |
| Observable | pass (scout reports the suppression factor) |
| Settlement consumption | pass — `cumulativeQuality` and test weight are read by `applyHarvestCompletion` |
| Runtime probe | not performed |
