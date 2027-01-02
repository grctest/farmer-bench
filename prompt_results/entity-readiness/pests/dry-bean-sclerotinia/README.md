# Dry bean sclerotinia — FarmBench individual-entity audit

Static, source-first audit of the single `dry_bean_sclerotinia` disease entity for `prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md`. Re-derived from the current tree on 2026-12-29. The original audit did not modify source; the remediation that followed it is recorded in [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Verdict (post-remediation)

**Fully functional** for the technical-support loop. All twelve audit findings (SCL-01 through SCL-12) are **Implemented and verified** in the current tree, with regression tests in `tests/unit/entity-readiness/pests-dry-bean-sclerotinia-impl.test.ts` (16 pass, 0 fail) and scoped existing-test re-runs recorded in [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The economic result remains source-derived arithmetic; no reference-year NAV or dispatcher NAV run was executed.

The original 2026-12-29 audit verdict is preserved below as historical evidence.

## Original audit verdict (pre-remediation, 2026-12-29)

**Partially functional.**

- **Technical support: partially functional.** The whole-field loop exists end to end (`PEST_PROFILES` -> seeded infection pressure stored on the stand, post-spray suppression with per-mode resistance, `scout_field` economics and alerts, harvest settlement of the disease grade/value, sale price, invariants). Three high-severity gaps break the promised loop in common agent paths: a zoned field never receives the infection telemetry and so bypasses sclerotinia settlement; completed-spray quality (rate, washoff, tank-mix conflict) is not carried into harvest, so a cut-rate or rained-off pass earns the full 0.6 protectant efficacy; and dry bean reaches `mature` only when planted on May 15–16 under shipped seeds 1 and 3 (never on seed 2), which strands the harvest leg of almost every permitted planting date.
- **Economic result: not runtime-probed; source-derived arithmetic only.** At the catalog price and yield a dry-bean acre is worth 70,000¢; treating at `0.6` efficacy against a 0.25 loss cap costs 3,200¢ and breaks even at pressure 0.3048 on seed 1. That threshold is internally consistent with `pestTreatmentDecision`, but the unsprayed harvest grading haircut (`sclerotiniaTimingGrade`, 0.6 at pressure >= 0.55) takes 40% of eligible value, contradicting the published 25% maximum loss. Per the prompt the technical-support and economic results are reported separately; neither a reference-year NAV nor any dispatcher run was executed.

## Fixed experiment record (for any evidence)

| Field | Value |
|---|---|
| Seed | `1` (plus `2` and `3` for the phenology arithmetic) |
| Ruleset | default `standard` |
| Opening scenario | default FarmBench sandbox scenario (same default used by the runner) |
| Horizon | 365 days / 1 year, four phases per day |
| Runtime probe | none executed (no operator authorization) |

## Evidence classes used

- **source-verified** — read directly from current source on 2026-12-29.
- **source-derived arithmetic** — computed from exported pure source helpers with a fixed seed (for example `dailyWeather` + `gddForDay`); proves a bound or impossibility, never dispatcher success.
- **historical** — only the superseded 2026-12-28 report (its symbol-anchor checks were shallow and its `advancePestPressure` export remark is inaccurate; not used as current status).
- **committed-artifact** / **runtime-probed** — not used for any current-state claim.

## Report contents

- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md)
- [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md)
- [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md)
- [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md)
- [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md)
- [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md)
- [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md)
- [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- [stages.md](stages.md)

## Headline findings

| ID | Severity | Summary |
|---|---|---|
| SCL-01 | High | Dry bean only matures if planted May 15–16 (seeds 1, 3); seed 2 never matures in-year |
| SCL-02 | High | Harvest settlement ignores spray rate, washoff and tank-mix conflict: full 0.6 efficacy for any in-window fungicide |
| SCL-03 | High | Zoned dry bean/sunflower never receives `infectionPressure`, so sclerotinia settlement is neutral on zoned fields |
| SCL-04 | Medium | Scouting record pressure is the generic noised component, so the threshold alert and the persisted infection can disagree |
| SCL-05 | Medium | Unsprayed `sclerotiniaTimingGrade` haircut reaches 40% vs the profile's 25% maximum loss |
| SCL-06 | Medium | Forecast pressure divides one day's GDD by the 380 GDD seasonal threshold, so the forecast alert never crosses 0.2 |
| SCL-07 | Medium | `harvestExplainView` hardcodes corn/soybean for the disease limiter, so dry bean sclerotinia loss is not explained |
| SCL-08 | Low | `pestDailyGrowth` has zero callers in `src/` or tests |
| SCL-09 | Low | `lat.md` attributes `beneficialFieldFactor` to `fieldPestQuality`; live code uses `cropRelevantBeneficialSuppression` |
| SCL-10 | Low | `sclerotiniaHarvestSettlement` reads `CROP_SPRAY_WINDOWS.dry_bean` for sunflower too |
| SCL-11 | Low | Zoned resistance accrual uses total `sprayApplications` instead of per-mode history |
| SCL-12 | Low | `scout_field` description says "~15%" while the dry-bean threshold is 0.3048 |
