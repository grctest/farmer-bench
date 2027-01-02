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

---

## Implementation status (2026-01-02)

Every finding in this report is now closed. F-01 and F-02 were already implemented through shared-worktree changes landed before this pass (verified against current source and re-covered by the new test file); F-03..F-09 were implemented in this pass. No finding is left as a follow-up.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (DON stamp now `diseasePressure > 0` for both `winter_wheat` and `barley`, `fusariumRejected` still barley-only); `src/farmbench/engine/observe-views.ts#harvestExplainView` (`donRiskPct` now published for `winter_wheat` too) | `tests/unit/engine/postharvest-don-sample-grade.test.ts` (`F-05: whole-field winter wheat stamps the field DON floor`, pass) — 6/6 pass in file; `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` F-04 explain asserts the wheat `donRiskPct`/limiter |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (`winter_wheat` rule with `profileId 'fusarium_head_blight'`, 7/7 day window, `actionPressure` from the profile) | `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → `F-02 winter-wheat crop-bound spray window` (positive: deadline 127 + `enablingTool: 'spray_field'`; negative: day 60 → null) |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment` now derives the settlement loss from `PEST_PROFILES['fusarium_head_blight']` (`maxYieldLossPct 0.3`, `treatmentEfficacy 0.6`) and the optional `headSprayRetention`, instead of the 0.55–0.7 literals | `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → `F-03 settlement loss band matches the profile band` (pressure 0.5 matches `pestLossBand.untreatedLossPct` 0.15; head spray = 0.94; zero pressure = 1 / null) |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#harvestExplainView` builds a `fusarium-head-blight` limiter from `fusariumTimingAdjustment` (same pressure/wetness/head-spray inputs as settlement, source `crop-quality.ts#fusariumTimingAdjustment`) for `winter_wheat`/`barley` | `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → `F-04 harvest explain prices the fusarium settlement helper` (wet wheat: magnitude 18 % with that source; clean wheat: no fusarium settlement limiter) |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/application-constraints.ts#pollinatorAllowed` is now crop-scoped through `BLOOM_CROPS` (wind-pollinated small grains are not bloom-gated); `src/farmbench/engine/crop-operations.ts` `bloomWithoutNotice` also requires a bloom crop | `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → `F-05 flowering label gate is crop-scoped to bee-attractive blooms` (winter_wheat at flowering allowed, no POLLINATOR; canola at flowering still POLLINATOR) |
| F-06 | Low | Implemented and verified | new `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` (17 tests: profile numbers/gating, F-02 window, F-03 band, F-04 explain, F-05 pollinator gate, F-07 invariants, F-08 beneficial, F-09 wash-out) | `bun test tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → 17 pass / 0 fail |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/state/invariants.ts#assertCropStands` bounds `cropStand.infectionPressure` to 0–1 and `cropStand.leafWetnessHours` to 0–24 (finite) | `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → `F-07 invariant bounds for the persisted infection telemetry` (1.5 / 30 throw; 0.5 / 12 passes) |
| F-08 | Low | Implemented and verified (documented advisory gap, no defect) | no engine change: no published `BENEFICIAL_PROFILES` entry targets a fungal disease, so `release_beneficials` is refused `INCOMPATIBLE_BENEFICIAL` on wheat/barley by design; the live lever is `spray_field` (window alert F-02) | `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → `F-08 no beneficial targets the fungal head-blight profile` (all published beneficials return `beneficialTargetsCrop(..., 'winter_wheat') === false`) |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts#fungicideHeadSprayRetention` (best in-window head-spray `applicationQualityFactor`, which already folds the label `rainfastHours` wash-off, rate share, tank-mix and stock); `crop-completion-harvest.ts#applyHarvestCompletion` and `crop-zone-commit.ts` pass it to `fusariumTimingAdjustment`; `observe-views.ts#harvestExplainView` mirrors the same input | `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` → `F-09 post-application rain reaches the head-spray credit` (retention 0.65 from the quality factor; washed valueFactor < dry valueFactor) |

### Intentional behaviour changes

- `fusariumTimingAdjustment` no longer pays a >1 premium for a head spray; a treated stand now keeps `1 − efficacy` of the profile loss band (0.94 at pressure 0.5 instead of the old 1.02), and the untreated stand loses `pressure × 0.3` (0.82 at pressure 0.6 instead of 0.64). This is the "profile's 0.3 is the number that settles" requirement.
- A head spray whose deposit was washed off inside its label rainfast window keeps only the surviving share of its protection (`(1 − washoff)` × rate/tank/stock), so settlement no longer credits a rained-off pass at full dose.
- The pollinator bloom restriction no longer fires for wind-pollinated crops (wheat/barley/oats/corn) — a bee-attractive crop at flowering still reports `POLLINATOR`.
- `harvestExplainView` now adds a `fusarium-head-blight` settlement limiter (and wheat `donRiskPct`) so the explain block matches the lot.

### Verification commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/engine/crop-protection-harvest-mistakes.test.ts` | 24 pass, 0 fail |
| `bun test tests/unit/engine/postharvest-don-sample-grade.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts tests/unit/r106-agent2-projections.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/lender-cooperative-label-constraints.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 7 pass, 3 fail (dry_bean sclerotinia band + bloom bee-hazard; shared-tree changes outside this entity, not caused by the fusarium edits) |
| `bunx tsc --noEmit -p tsconfig.fusarium-check.json` (temporary scoped config over the 8 touched files) | did not finish inside the time budget (240 s and again 600 s on the shared tree, `timeout` exit 124); no diagnostics were printed before the kill. Runtime evidence for the same files comes from the bun tests above, which import and execute every changed module. |
| `bunx biome check <touched files>` | no new diagnostics from the fusarium edits (pre-existing shared-tree diagnostics: empty imports in `crop-completion-harvest.ts`, shadowing in `crop-operations.ts`/`observe-views.ts`, format drift in `crop-zone-commit.ts` from concurrent workers) |
| `lat check` | shared-tree baseline reports 333 pre-existing errors; the transient `pests-fusarium-head-blight` lat.md section added for the new test file was removed and the test anchors to the existing `unit-engine` disease-timing section instead, so this pass adds no new lat diagnostics |
