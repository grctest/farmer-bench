# Findings and fixes

Re-derived on 2026-12-29 from current source for `prompts/plan-prompt/pest-08-waterhemp.md`.
Evidence class is `source-verified` (or `source-arithmetic` where marked). No runtime probe was run.

Severity scale: **Critical** core-loop blocker / state corruption / harness crash / money mint; **High** advertised capability dead / materially misleading / exploitable / major compliance gap; **Medium** partial mechanic / hidden state / material agent friction; **Low** localized schema/document/helper drift.

## Ranked findings

| Id | Severity | Finding | Fix (exact file/symbol) |
|---|---|---|---|
| F-01 | Medium | `pestObservationAlerts` ignores the scouted pest and selects the crop's first profile. It passes `{weeds: pressure, insects: pressure, disease: pressure}` into `profileForCropState`, so on corn the first crop profile (`corn_rootworm`) wins and on soybean `soybean_aphid` wins. A waterhemp scouting read therefore raises e.g. `pest:threshold:F-001:corn_rootworm` and prices the alert with 2,600¢/0.25/0.75 instead of waterhemp's 1,800¢/0.30/0.85. The alert also omits the numeric economic threshold and stage window. | `src/farmbench/engine/pests.ts#pestObservationAlerts`: derive the profile from the latest scouting entry's `treatment.profileId` (fallback: `focus === 'weed'` → `waterhemp`), not from three equal synthetic components; include `economicThreshold`, `actionThreshold` and `susceptibleStages` on the alert `data` and message. |
| F-02 | Medium | No beneficial release can target a weed. `BENEFICIAL_PROFILES` in `src/farmbench/engine/beneficials.ts` lists only insect `targetPestIds`; `beneficialSuppression(field, 'waterhemp', clock)` always returns 1 and `cropRelevantBeneficialSuppression` with `activePestIds: ['waterhemp']` returns 1. `fieldPestQuality`'s `beneficialFactor` is therefore inert for waterhemp and the stage-9 "or a beneficial release" remedy does not exist for this entity. | Either add a published weed/biocontrol profile to `BENEFICIAL_PROFILES` (with provisional/source register rows) or document beneficials as insect-only and stop implying a weed-release remedy in `pestObservationAlerts`/`weedManagementAlerts`. |
| F-03 | Medium | Invalid mechanical weed tooling is not checked at booking and is destructive at completion. `start_work_order` (`resolveOperationSeams`, `src/farmbench/tools/registry-work-orders.ts`) only verifies that a requested implement is owned; `weedToolDecision` runs only in `src/farmbench/engine/crop-operations.ts` at completion, where `!decision.allowed` mutates state (seed bank `mechanicalSeedbankAfter(..., failed=true)` and `sprayDamage +0.08/0.15`) and emits a notice. `scout_field`'s `weedLadder` (`src/farmbench/tools/registry/field-work.ts`) is cost-ordered only and does not publish stage/crop eligibility. | Call `weedToolDecision` at booking (cropId from the stand, stage from `weedStageFromSeedbank(state-derived)`), refusing `HOE_NON_ROW_CROP` / `WEED_TOO_LARGE_FOR_MECHANICAL` before any order is queued; publish the same eligibility beside `weedLadder` in `scout_field`. |
| F-04 | Medium | Harvest-level pest economics are booked only on a disease pressure. In `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, the corn/corn_early/soybean branch runs only when `stand.infectionPressure > 0`, and both `pestValueFactor`/`pestEconomics` are gated on `diseasePressure > 0`. Waterhemp reaches the lot only indirectly through the daily `pestQuality` → `biologicalYieldPerAcre`/`cumulativeQuality` (test weight grade), never through `pestSettlementEconomics`. Daily `fieldPestQuality` also uses one `settledProfile`, so higher disease pressure can zero the weed guild for the day. | Either add a persisted weed-pressure channel on the stand (mirroring `infectionPressure`) consumed by the harvest branch, or label the harvest `pestSettlementEconomics` readout as disease-only and keep weed loss sourced from `cumulativeQuality`. |
| F-05 | Low | `pestDailyGrowth` is dead code: zero callers in `src/` and `tests/` (it is listed in `scripts/unused-exports-baseline.json`). The prompt treats it as an advisory-only helper; it is actually uncalled. | Wire it into `pestEpidemiologyAdvice` or delete it and the baseline entry; add a unit test if retained. |
| F-06 | Low | Waterhemp is absent from the observation yield-limiter advisory degree-day loop (`src/farmbench/engine/observe-views.ts` iterates only `['corn_rootworm', 'fusarium_head_blight']`). The agent never sees a waterhemp degree-day band in `get_field_status`/yield limiters even though the profile exists for corn/corn_early/soybean. | Derive the iterated list from `PEST_PROFILES` filtered by `cropIds` (excluding provisional), or add `waterhemp`. |
| F-07 | Low | Documented gap (not a defect per prompt): the 10/35 °C, 250 DD band is advisory-only. `pestDegreeDayPressure` feeds only advisory/forecast/observation paths; live `pestPressureComponents` scales the seeded growth by `pestDegreeDayShare(profile, stand.gddAccrued)` using the crop GDD, not the waterhemp band, and has no temperature-band term for weed growth. | Keep as a documented gap, or add a live band-derived thermal term to `pestPressureComponents` when the product owner authorises a settlement change. |

## Regression scenarios (for every finding)

Each fix should add a positive and a negative scenario in the existing unit suite:

- **F-01** — positive: a `scout_field`-style record with `focus: 'weed'`, `treatment.profileId: 'waterhemp'` on corn raises `pest:threshold:<field>:waterhemp` with the 6.98% economic threshold; negative: a record with no `treatment`/focus must not be labelled waterhemp, and a non-waterhemp focus must keep its own profile.
- **F-02** — positive: an active weed-targeting beneficial lowers `beneficialSuppression(field, 'waterhemp', clock)` below 1; negative: an insect-only release leaves the factor exactly 1 on a waterhemp-only field.
- **F-03** — positive: booking a hoe on a broadcast soybean stand returns `HOE_NON_ROW_CROP` with no state change; negative: a valid weeder on a small-seedbank corn stand still books, and the completion outcome path still handles a pass invalidated by later stage growth.
- **F-04** — positive: a waterhemp-only stand with no disease pressure submits its weed pressure to the harvest settlement; negative: a clean stand still yields `valueFactor = 1` and no pest economics.
- **F-05** — positive/negative: a unit test asserting `pestDailyGrowth` is either reachable from the advisory path or absent from the export surface.
- **F-06** — positive: a corn stand at 250 GDD lists a `waterhemp-degree-day-band` limiter marked `advisoryOnly`; negative: a crop without the profile lists none.
- **F-07** — positive: at GDD ≥ 250 the waterhemp `degreeDayShare` is 1 and the advisory band matches; negative: zero GDD produces zero band pressure and no settlement change.

## Notes

- Prior report contents were replaced; this run re-derives findings from the current tree only.
- No runtime probe (fixed-seed dispatcher season) was executed; no economics verdict is claimed beyond source arithmetic.

## Implementation status (2026-01-02)

All findings re-checked against the current tree before editing; some earlier
items (F-04/F-05/F-06 and the profile-selection half of F-01) were already
corrected by shared-code changes and are confirmed by new regression tests.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Medium | **Implemented and verified** | `src/farmbench/engine/pests.ts#pestObservationAlerts`: alert `data` now carries `profileId`, `pressure`, `economicThreshold`, `actionThreshold`, `susceptibleStages`, `stage`, `cropId` and the message quotes the numeric economic threshold, action threshold and stage window. Profile selection already iterates guild-matched profiles and no longer picks the crop's first profile. | `tests/unit/entity-readiness/pests-waterhemp.test.ts` — "a weed scouting read raises the waterhemp alert, not the insect profile" (asserts `waterhemp` id, `spray_field`, `data.economicThreshold`, `data.actionThreshold`, `data.susceptibleStages`, message text and no `corn_rootworm` alert). |
| F-02 | Medium | **Implemented and verified (documented insect/disease-only)** | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` doc states every target is an insect or disease and no weed profile has a biological-control remedy. `pestObservationAlerts` only offers `release_beneficials` when a compatible beneficial target exists, so no waterhemp release is implied. | `tests/unit/entity-readiness/pests-waterhemp.test.ts` — `beneficialSuppression(field,'waterhemp',clock)` and `cropRelevantBeneficialSuppression(field,['waterhemp'],clock)` are exactly 1. |
| F-03 | Medium | **Implemented and verified** | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`: booking-time `weedToolDecision` gate refuses `HOE_NON_ROW_CROP` / `WEED_TOO_LARGE_FOR_MECHANICAL` before any order is queued (state unchanged; `enablingTool: spray_field`). `src/farmbench/tools/registry/field-work.ts#scout_field`: `weedLadder` rows now publish `allowed`, `code`, `efficacy`, `detail` plus `weedLadderStage`. | `tests/unit/entity-readiness/pests-waterhemp.test.ts` — hoe on broadcast `winter_wheat` → `HOE_NON_ROW_CROP` with `result.state === input`; large seedbank → `WEED_TOO_LARGE_FOR_MECHANICAL`; valid hoe on medium corn still books; completion still rejects a pass invalidated by later growth. |
| F-04 | Medium | **Implemented and verified (already present, confirmed)** | `src/farmbench/engine/agronomy.ts` stamps `cropQuality.settledPestPressure`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` reads the settled profile's own pressure (`settledPestPressure`) for non-disease guilds instead of gating on `diseasePressure > 0`. | `tests/unit/entity-readiness/pests-waterhemp.test.ts` — dry waterhemp stand (`infectionPressure: 0`, `settledPestProfileId: 'waterhemp'`, `settledPestPressure: 0.8`) books `pestEconomics.profileId === 'waterhemp'` and `valueFactor < 1`; clean stand books no pest economics. |
| F-05 | Low | **Implemented and verified (already present, confirmed)** | `pestDailyGrowth` is now called from `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (`advisoryDailyGrowth`); not dead code. | `tests/unit/entity-readiness/pests-waterhemp.test.ts` — `pestEpidemiologyAdvice(...).advisoryDailyGrowth > 0` and `advisoryOnly === true`. |
| F-06 | Low | **Implemented and verified (already present, confirmed)** | `src/farmbench/engine/observe-views.ts` yield-limiter advisory loop now iterates `PEST_PROFILES` filtered by crop (so `waterhemp` appears on corn/corn_early/soybean). | `tests/unit/entity-readiness/pests-waterhemp.test.ts` — corn at 250 GDD publishes `waterhemp-degree-day-band` with `advisoryOnly: true`; a crop without the profile publishes none. |
| F-07 | Low | **Confirmed documented gap (advisory-only by design)** | No settlement change; degree-day band remains advisory. | `tests/unit/entity-readiness/pests-waterhemp.test.ts` — `pestDegreeDayShare(waterhemp, 0) === 0`, `(waterhemp, 250) === 1`; `pestSettlementEconomics` prices `waterhemp` from the settled profile. |

### Intentional behaviour changes

- Booking a mechanical weed order with a hoe on a non-row crop now fails closed
  at `start_work_order` (`HOE_NON_ROW_CROP`) instead of being accepted and
  damaging the stand at completion.
- Booking steel over a large seedbank fails closed at booking
  (`WEED_TOO_LARGE_FOR_MECHANICAL`).
- `scout_field.weedLadder` rows carry eligibility fields (`allowed`, `code`,
  `efficacy`, `detail`) and `weedLadderStage`.
- Pest threshold alerts now disclose numeric economic/action thresholds and the
  susceptible stage window in `data` and the message.
