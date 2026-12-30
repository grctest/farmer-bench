# Findings and fixes — `fusarium_head_blight`

Re-derived from the current tree on 2026-12-29. All findings are **source-verified**; none are runtime-probed.
Severity scale: Critical (core-loop blocker / state corruption / crash / money mint), High (advertised capability dead / materially misleading / economically exploitable / major compliance gap), Medium (partial mechanic / hidden state / material agent friction), Low (localized schema/doc/helper drift).

| Id | Severity | Finding | Fix (file → symbol) |
|---|---|---|---|
| F-01 | Medium | Whole-field harvest never stamps `donRiskPct` for `winter_wheat` (only `barley`), so a high-pressure wheat lot cannot raise `mycotoxinRiskIndex` and is not refused on DON. The zoned path does stamp it for both hosts, so zoned and whole-field wheat disagree. | `src/farmbench/engine/crop-completion-harvest.ts:1226–1234` — compute `donRiskPct = Math.round(diseasePressure * 100)` for both `winter_wheat` and `barley` (and keep `fusariumRejected` barley-only). |
| F-02 | Medium | `CROP_SPRAY_WINDOWS` has no `winter_wheat` rule, so `cropSprayWindowAlert` returns `null` and a winter-wheat grower never gets the crop-bound head-blight window/deadline alert that barley gets. | `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (line 1365) and `CropSprayWindowRule.cropId` union — add a `winter_wheat` rule with `profileId:'fusarium_head_blight'`, `startsBeforeFloweringDays:7`, `endsAfterFloweringDays:7`, `actionPressure:0.16`. |
| F-03 | Medium | `fusariumTimingAdjustment` hard-codes the settlement loss band (0.55–0.7 value factor) instead of the profile's `maxYieldLossPct = 0.3` / `treatmentEfficacy = 0.6`. At pressure 1.0 it settles a 40% loss while `pestLossBand`/`pestSettlementEconomics` publish a 30% max loss (15% at pressure 0.5). Advisory and settlement disagree, and the profile's 0.3 is not the number that settles. | `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment` (2190) — derive the untreated/treated share from `pestLossBand` (or `profile.maxYieldLossPct` and `treatmentEfficacy`) instead of literals; reuse the same helper in scouting so both surfaces publish the identical number. |
| F-04 | Medium | `harvestExplainView` only builds the `disease` limiter for `corn`/`corn_early`/`soybean`. For winter wheat and barley the actual head-blight haircut is applied by `fusariumTimingAdjustment` but `explain.yieldLimiters` shows only an `advisoryOnly` degree-day band, so the agent cannot see the settled loss source. | `src/farmbench/engine/observe-views.ts#harvestExplainView` (4273) — extend the disease block to wheat/barley using `fusariumTimingAdjustment`'s valueFactor with `source` naming it, so `explain` matches the lot. |
| F-05 | Medium | The only effective fungicide window is `stage === 'flowering'`, but `fungicide-generic.bloomRestricted` is `true` and `bloomActive`/`coloniesForaging` are keyed to `stage === 'flowering'`. On any farm with a foraging apiary, the head-blight treatment produces a `POLLINATOR` violation + efficacy cut in standard mode, or is refused in strict mode. | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS['fungicide-generic']` (769) and/or `src/farmbench/tools/work-order-label-checks.ts:181` — distinguish wind-pollinated small grains from bee-attractive crops (crop-scoped `bloomRestricted`), or cap the label to bee-attractive crops. |
| F-06 | Low | Zero tests reference `fusarium_head_blight` directly (`rg fusarium_head_blight tests/` = 0). The only nearby coverage is a standalone `donAdjustedMycotoxinRisk` test and generic pest tests. | Add `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` covering profile numbers, flowering-stage gating, harvest grade/value factor, barley DON reach, and refusal codes. |
| F-07 | Low | `assertCropStands` validates `cumulativeQuality` and GDD but not the persisted `infectionPressure` (0–1) or `leafWetnessHours` (0–24) that feed harvest `valueFactor` and `donRiskPct`. | `src/farmbench/engine/state/invariants.ts#assertCropStands` (1176) — add 0–1 / 0–24 finite bounds on `cropStand.infectionPressure` and `cropStand.leafWetnessHours`. |
| F-08 | Low | Restated advisory gap (not a defect per prompt): `pestDailyGrowth` has no production caller (`src/` only tests), and no published `BENEFICIAL_PROFILES` entry targets `fusarium_head_blight`, so `release_beneficials` is refused on wheat/barley and the beneficial lever is inert for this disease. | Document the gap; if a beneficial is intended for head blight, add a `targetPestIds` entry in `beneficials.ts#BENEFICIAL_PROFILES` and update `provisional.ts`/`source-register.ts`. |
| F-09 | Low | No post-application rain wash-out: `rainfastMet` only checks dry hours at booking. After the spray completes, later rain does not reduce the deposited dose or the head-blight protection credit (`fungicideSprayedAtHead` is completion-time only). | `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` (or the harvest head-spray credit) — apply a bounded wash-out factor when rainfall exceeds the label `rainfastHours` after completion; add the regression pair below. |

## Regression scenarios

Each finding needs a positive and a negative scenario.

### F-01 — winter-wheat DON
- **Positive:** a `winter_wheat` stand with `infectionPressure = 0.8`, `leafWetnessHours = 15`, harvested unsprayed → lot has `donRiskPct = 80`, `mycotoxinRiskIndex >= 80`, and a sale quote marks it mycotoxin-suspect; `cropQualityRefusal` treats it as sample.
- **Negative:** a `winter_wheat` stand with `infectionPressure = 0` → lot has no `donRiskPct` and `mycotoxinRiskIndex = 0`.

### F-02 — winter-wheat spray window
- **Positive:** `cropSprayWindowAlert({cropId:'winter_wheat', fieldId:'F-1', floweringDay:120, currentDay:118, pressure:0.2})` returns an alert with `enablingTool:'spray_field'` and deadline 127.
- **Negative:** same inputs at `currentDay: 60` return `null` (outside the -7/+7 window).

### F-03 — loss band source
- **Positive:** `pestLossBand` and `fusariumTimingAdjustment` at pressure 0.5 for the fusarium profile return the same loss share (0.15 with `maxYieldLossPct 0.3`), and the lot's value factor equals `1 - 0.15`.
- **Negative:** pressure 0 returns valueFactor 1 and no grade change.

### F-04 — harvest explain parity
- **Positive:** `harvestExplainView` for a wheat stand at pressure 0.6 contains a disease limiter whose source is `crop-quality.ts#fusariumTimingAdjustment` with magnitude `1 - 0.64`.
- **Negative:** a clean wheat stand has no fusarium settlement limiter (only, at most, the advisory band).

### F-05 — pollinator gate on small grains
- **Positive:** `checkApplicationLabel` with the generic fungicide on `winter_wheat` at `stage:'flowering'` and an active apiary returns allowed with no `POLLINATOR` reason.
- **Negative:** the same call on a bee-attractive crop at flowering still reports `POLLINATOR`.

### F-06 — entity-readiness test
- **Positive:** a new test asserts `PEST_PROFILES.fusarium_head_blight` numbers, gating (`flowering` only), harvest `worstGrade`, and barley `donRiskPct`.
- **Negative:** a stage outside `flowering` produces no `profileForCropState` match; an out-of-crop (`corn`) lookup returns `undefined`.

### F-07 — invariants
- **Positive:** `assertStateInvariants` throws on a hand-built state with `cropStand.infectionPressure = 1.5`.
- **Negative:** a state with `infectionPressure = 0.5`, `leafWetnessHours = 12` passes.

### F-08 — requested beneficial gap
- **Positive (after fix):** `cropRelevantBeneficialSuppression` returns < 1 on a wheat field with an active release targeting `fusarium_head_blight`.
- **Negative (currently):** `beneficialTargetsCrop(any, 'winter_wheat')` is false and `release_beneficials` returns `INCOMPATIBLE_BENEFICIAL`; alerts offer only `spray_field`.

### F-09 — post-application rain wash-out
- **Positive:** a completed flowering head spray followed by 30 mm of rain within the rainfast window yields a reduced head-spray protection factor at harvest (e.g. valueFactor < the dry-spray result).
- **Negative:** the same spray with no rain keeps the full head-spray credit (`US No. 1`/`US No. 2` per pressure).

## Notes

- Prior `findings-and-fixes.md` content was replaced; this run re-derives findings from the current tree only.
- No source, test, catalog, config or `lat.md/` file was modified.
- Runtime probes (fixed-seed dispatcher runs) were not performed in this pass.
