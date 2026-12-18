# Findings and fixes — corn → soybean rotation seam

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash,
money mint) · **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap) · **Medium** (partial mechanic,
hidden state, material agent friction) · **Low** (localized schema/document/helper
drift).

| ID | Sev | Finding (source-verified) | Exact file/symbol fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| **RS-A** | **High** | The documented 5/10/15% continuous-corn yield ceiling is unreachable on the default harvest path. `harvest` ∈ `ZONE_DE_OPS`; in `scheduler/index.ts` the guard `!(deGated && deZoned)` skips whole-field `applyCropWorkOrderCompletion` (hence `applyHarvestCompletion` → `harvestedYield(..., {fieldHistory, cropId})`) whenever the field has zones. Zoned harvests settle through `crop-zone-commit.ts#applyZoneDECommit` → `crop-zones.ts#zoneHarvestYieldPerAcre`, which has no rotation argument and never calls `continuousCornYieldFactor`. `realism_v1` materializes zones on every field, so the published ladder is dead in normal play; zoned yield instead carries a different, stronger compounded multiplier via `agronomy.ts` `managementQuality` (`refinedRotationQualityFactor` × `zonedRotationPenaltyFactor`). | In `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre` (or the `case 'harvest'` branch of `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`), multiply `harvestedYieldPerAcre` by `continuousCornFactorForHistory(historyForFieldZone(field.zoneHistories, zoneId), cropId)` from `yield.ts`, using the zone's `priorCropHistory` / mirrored `zoneHistories`. To avoid double-pricing, either drop the corn consecutive term from `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` so the ladder is the single corn authority, or document the compounded curve as the zoned authority and stop advertising the 5/10/15 ladder. | A zoned field's second consecutive corn harvest is exactly 5% below an otherwise identical soybean-break field; third = 10%, fourth+ = 15%. | A soybean year between two corn years returns the factor to 1 on the zoned path (no residual corn haircut). |
| **RS-B** | **Medium** | The soybean legume credit is a flat 40 lb/ac (`crop-zones.ts#LEGUME_N_CREDIT_LB_AC.soybean`) banked unconditionally for any non-consecutive soybean in `crop-completion-harvest.ts` and `crop-zone-commit.ts`, while `cropNitrogenFixationFraction('soybean', soilN)` can be suppressed up to 100% by soil N and `settleCropNutrientsAtHarvest` applies fixation only to alfalfa. A failed/low-yield/high-N soybean year banks the same credit as a strong low-N year, so the pool does not reconcile with the season's settled N balance. | Derive the banked credit from the soybean stand's realized fixation: in both harvest paths replace the flat `crop.nitrogen_credit_lb_ac` branch with `min(catalogCreditLbAc, fixationFraction * cropUptakeBaseline('soybean').nitrogenKgHa / 1.12085)` (or use `nutrientSettlement.returnedKgHa.nitrogenKgHa` converted back to lb/ac), keeping the `priorCropId !== 'soybean'` no-stack guard and the half-nitrate/half-ammonium split. Add the derivation to `lat.md/nutrient-herd-detail.md#Timing and retention`. | A soybean year on a high-N soil (suppressed fixation) or with a failed stand banks materially less than 40 lb/ac. | A clean, low-N, full-yield soybean year still banks the full catalog 40 lb/ac. |
| **RS-C** | **Low** | `field-history.ts#withPlantingHistoryQuality` is defined but has no caller, and its `initialQuality` output is never read in production; the real establishment effect is delivered through `plantingRotationQuality` → `effectData.seedQuality`. Dead helper invites an agent to assume a second, unpriced establishment channel. | Either delete `withPlantingHistoryQuality`, `PlantingQualityField.initialQuality` and the `legumePredecessorQualityCredit` call inside it, or call it from `applyPlantCompletion`/zoned plant commit and consume `initialQuality` in `yieldPotential`; document whichever model is chosen in `lat.md/crops.md#Crop quality and rotation memory`. | Planting a soybean after corn seeds a persisted establishment quality that the stand then consumes. | Planting corn after corn creates no duplicate history row and no unread `initialQuality`. |
| **RS-D** | **Low** | The strict-rotation rejection branch in `registry-work-order-planting.ts#createPlantingWorkOrder` (~lines 1509–1535) reads `rotationPolicy` and emits `ROTATION_REJECTED`, but `rotationPolicy` is absent from the closed `plant_field` schema (`schemaWithExtraArgs` + `fallbackArgKeysFor`) and `validateToolArgs` rejects unknown keys, so the branch is unreachable from the public surface. Documented behavior (advisory only) is therefore consistent, but the code is dead. | Add `rotationPolicy`/`rotation_policy` enum keys to `plant_field`'s declared schema and description in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (and to `handlerArgSurfaceFor` if required), or remove the strict branch and the `StrictPolicy` input from `rotationAcceptance` and state advisory-only in `lat.md/land-water.md#Crop history and rotation`. | A strict-policy `plant_field` call on back-to-back corn returns `ROTATION_REJECTED` with `enablingTool: plant_field`. | A default `plant_field` call still succeeds with a `rotation_interval_short` warning. |
| **RS-E** | **Low** | `field-history.ts#withFieldHistory` replaces a same-year row using `yearIndex` alone, so a cover-mix termination row banked earlier in the crop-year is overwritten by the cash-crop harvest row and the cover is no longer observable. Prior audit finding RS-03, still open. | Key replacement on `(cropId, yearIndex)` inside `withFieldHistory` while keeping the four-row bound and updating `assertHistoryAndGradedLots` to allow two rows for one year (keyed by crop), or add a `coverCropCrops` disclosure field to `get_field_status` and document the precedence in `lat.md/crops.md#Intercropping and polyculture`. | History shows both `cover_mix` and `corn` for the same year with the cash crop's yield. | A duplicate `(cropId, yearIndex)` row is still rejected by the invariant. |
| **RS-F** | **Low** | `observe-views.ts#harvestExplainView` calls `harvestedYield(..., {fieldHistory, cropId})` so the rotation factor is folded into aggregate `qualitySplit.damagePct`, but emits no named `continuous-corn` / rotation limiter; an agent cannot see the exact 5/10/15% loss from the explanation. | Push a limiter: `pushLimiter('continuous-corn', 1 - continuousCornFactorForHistory(field.fieldHistory, cropId), 'yield.ts#continuousCornYieldFactor')` in `harvestExplainView` before the `MAX_EXPLAIN_YIELD_LIMITERS` truncation, and apply the same factor on the zoned path once RS-A is fixed. | A third consecutive corn field reports a 10% `continuous-corn` limiter with the source label. | A soybean-break field reports no `continuous-corn` limiter. |

## Resolved since prior audit

- **RS-01 (prior Medium) — resolved in part.** The prior report claimed
  `plantingRotationQuality` had no production caller. Current source calls it from
  `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  (~line 1537 → `seedQuality` at ~line 1570) and
  `#createZonedPlantingWorkOrder` (~line 2112 → `seedQuality` at ~line 2123), and the
  plant settlement handlers consume that `seedQuality`
  (`crop-completion.ts#applyPlantCompletion` ~line 885;
  `crop-zone-commit.ts` plant case ~line 823). The rotation establishment differential
  is therefore live. The narrower `withPlantingHistoryQuality` half of RS-01 remains
  open and is re-labeled RS-C (Low) above.
- **Prior "continuous-corn ladder live" claim — partially resolved / now defective.**
  The wiring `harvestedYield(..., {fieldHistory, cropId})` does exist in
  `crop-completion-harvest.ts#applyHarvestCompletion`, but the default zoned path
  bypasses it; this is re-reported as RS-A (High), not as a resolution.
- **Prior stage-1/4 items confirmed still resolved:** `withFieldHistory` bounds history
  to four rows; corn removal is debited through `settleCropNutrientsAtHarvest`;
  soybean banks its legume credit; invariant `assertHistoryAndGradedLots` fails closed.

## Not re-reported

No Critical findings. No money mint was found: the legume credit adds soil N (a
bounded agronomic pool with a NAV adjustment), never cash, and nutrient export is
capped by the live pool. No state corruption or harness crash was identified from
source. Post-remediation notes in the prompt (water-stress diagnostics,
settled-lot pricing, grain handling, harvest grade, strip-trial exports) were
treated as current implementation notes and not re-litigated here.
