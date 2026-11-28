# Entity-readiness audit index — Corn to soybean rotation seam (`corn→soybean seam`)

**Overall verdict: Partially functional.**

- **Technical support:** History write, 4-season bound, rotation acceptance and the soybean N credit are live, but the advertised 5/10/15% continuous-corn penalty has no live caller in the harvest completion, and the once-per-crop-year dedupe helper is unwired.
- **Economics:** No sale-price claim is audited here. The observed gap is biological/quality carry-over: a continuous-corn yield haircut is not applied to realised harvest in the path read, so a paper penalty does not move cash.
- **Audit record:** seed `fixed seed not executed (source-only)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent runs corn → soybean → corn → soybean on one field and audits the hand-off`, horizon `four field-years; no runtime season executed`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| CS-01 | High | open | Continuous-corn 5/10/15% penalty has no live caller at harvest |
| CS-02 | Medium | open | Rotation acceptance gives only a penalty; no absolute legume establishment bonus |
| CS-03 | Medium | open | Once-per-crop-year history dedupe helper has no external caller |

## Now-fixed / resolved

- CS-R1: History write and bounded sequence are live — `withFieldHistory` keeps the most recent four rows (field-history.ts:17-29); `cropHistorySequence` (:65-69) and `yearsSinceHistoryCrop` (:73-89) survive the year boundary in field state.
- CS-R2: Nutrient hand-off is live in both directions — `settleCropNutrientsAtHarvest` debits removal (crop-nutrients.ts:336; called crop-completion.ts:1349,1667); the soybean legume N credit banks to the field soil at crop-completion.ts:1674+; `cropNitrogenFixationFraction` is state-suppressed by soil N (nutrient-demand.ts:522-551).
- CS-R3: Final-planting deadlines share one RMA authority — `FINAL_PLANTING_DAYS` merges RMA_CROP_PROFILES (timing-curves.ts:931-940; calibrated-finance.ts:135,161) and `finalPlantingCoverage` (:969-979) uses it. Prior structural finding is not a defect; no runtime claim test was run.

## Stage documents

1. [History write](stage-01-history-write.md) — `withFieldHistory` writes one row per crop year and keeps the most recent four seasons.
2. [Continuous-corn penalty](stage-02-continuous-corn-penalty.md) — 5/10/15% penalties are published but not applied in the live harvest path.
3. [Rotation acceptance](stage-03-rotation-acceptance.md) — Soybean after corn gets relief from a penalty, not an absolute establishment bonus.
4. [Nutrient hand-off](stage-04-nutrient-hand-off.md) — Corn N/P/K debit and soybean N fixation credit reconcile across seasons.
5. [Repeatability](stage-05-repeatability.md) — Corn→soy→corn→soy twice; missing/out-of-order history fails non-destructively.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
