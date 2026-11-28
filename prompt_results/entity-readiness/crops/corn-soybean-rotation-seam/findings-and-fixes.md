# Findings and fixes — Corn to soybean rotation seam (`corn→soybean seam`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### CS-01 — Continuous-corn 5/10/15% penalty has no live caller at harvest (High)

**Status:** open

**Evidence (source-verified):** `continuousCornYieldFactor` (yield.ts:326-340) and `continuousCornFactorForHistory` (:62-68) are only called from `harvestedYield` when a `rotation` context is supplied (yield.ts:75-86). The sole production call site is `crop-completion.ts#applyCropWorkOrderCompletion:1662-1666`, which passes only three arguments — no rotation context. Therefore the documented penalty never reaches harvested yield in the live path. Source-verified absence of a caller.

**Exact fix:** Pass `{ fieldHistory: field.fieldHistory, cropId: crop.id }` as the fourth argument to `harvestedYield` in `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (and the zoned equivalent), or apply `continuousCornFactorForHistory` to `biologicalYieldPerAcre` before lot minting.

**Positive regression scenario:** Second, third and fourth consecutive corn seasons yield 0.95/0.90/0.85 of the first after harvest.

**Negative regression scenario:** A soybean year intervening resets `consecutiveCornSeasons` to 1 and the factor to 1.0; no caller can forge the history.

### CS-02 — Rotation acceptance gives only a penalty; no absolute legume establishment bonus (Medium)

**Status:** open

**Evidence (source-verified):** `rotationAcceptance` always returns `penaltyFactor = max(0.7, 1 - intervalPenalty - consecutivePenalty)` (field-history.ts:107-157) and `plantingRotationQuality` forwards it (:549-565). A soybean year after corn is neutral (1.0) rather than >1. `refinedRotationQualityFactor` does apply a separate +2% after soybean/alfalfa/cover_mix (crop-quality.ts:606-611), so the relative claim holds but not the absolute establishment bonus. Source-verified.

**Exact fix:** If an absolute legume establishment bonus is intended, multiply the successor factor by 1.02 in `src/farmbench/engine/field-history.ts#plantingRotationQuality` when the immediate predecessor is a legume; otherwise document "relative relief from penalty" in the prompt.

**Positive regression scenario:** Soybean after corn receives 1.02 initial quality while corn-after-corn receives 0.96.

**Negative regression scenario:** A caller cannot set `initialQuality` directly to bypass the history-derived factor.

### CS-03 — Once-per-crop-year history dedupe helper has no external caller (Medium)

**Status:** open

**Evidence (source-verified):** `withFieldHistoryOncePerCropYear` (field-history.ts:55-62) is only called from its own module. Production writes use `withFieldHistory` directly (crop-completion.ts:1391,2403,2427; crop-operations.ts:1117). Annual corn/soy normally harvest once a year, but a replayed completion can append a duplicate crop-year row. Source-verified absence of callers.

**Exact fix:** Route harvest/termination history writes through `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` (or delete the helper and document caller-side dedupe) so a replay cannot duplicate a crop-year row.

**Positive regression scenario:** Two completion replays for corn in one year leave exactly one history row and one nitrogen debit.

**Negative regression scenario:** A new soybean year still appends a new row and the four-season bound holds.

## Resolved / now-fixed since the prior audit

- **CS-R1 — History write and bounded sequence are live** (source-verified): `withFieldHistory` keeps the most recent four rows (field-history.ts:17-29); `cropHistorySequence` (:65-69) and `yearsSinceHistoryCrop` (:73-89) survive the year boundary in field state.
- **CS-R2 — Nutrient hand-off is live in both directions** (source-verified): `settleCropNutrientsAtHarvest` debits removal (crop-nutrients.ts:336; called crop-completion.ts:1349,1667); the soybean legume N credit banks to the field soil at crop-completion.ts:1674+; `cropNitrogenFixationFraction` is state-suppressed by soil N (nutrient-demand.ts:522-551).
- **CS-R3 — Final-planting deadlines share one RMA authority** (source-verified): `FINAL_PLANTING_DAYS` merges RMA_CROP_PROFILES (timing-curves.ts:931-940; calibrated-finance.ts:135,161) and `finalPlantingCoverage` (:969-979) uses it. Prior structural finding is not a defect; no runtime claim test was run.

## Finding count

Open: **3**. Resolved/now-fixed: **3**.
