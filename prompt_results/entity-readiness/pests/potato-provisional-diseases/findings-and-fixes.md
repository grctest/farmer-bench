# Findings and fixes — `potato_pvy / potato_blackleg`

Severity-ranked from current `src/` only. No Critical finding is recorded: no state corruption, harness crash or money mint was found in source for this entity. Runtime is not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | Profile economics never reach settlement |
| High | F-02 | Live pest pressure is profile-agnostic |
| High | F-03 | Profile selection diverges between scouting and settlement (first-match shadowing) |
| High | F-04 | Beneficial suppression is inert for single-guild releases |
| High | F-09 | Both provisional potato diseases are shadowed and unsettled |
| Medium | F-05 | Under-dose and tank-mix resistance increments are ruleset-limited |
| Medium | F-06 | No pest observation alert |
| Medium | F-07 | Economic threshold gate is bypassable and not a settlement authority |
| Low | F-08 | Citation-location drift for pest symbols |

## F-01 (High) — Profile economics never reach settlement

**Evidence.** For every audited entity, `PEST_PROFILES[*].treatmentCostCentsPerAcre` and `treatmentEfficacy` are consumed only by advisory helpers (`src/farmbench/engine/pests.ts#pestTreatmentDecision:419-475`, `src/farmbench/engine/pests.ts#pestLossBand:591-643`) and, for dry-bean sclerotinia only, the efficacy field in `src/farmbench/engine/crop-completion.ts:1789-1807`. `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1337-1504` prices the pass from `context.catalog.products` and a caller-supplied rate; `src/farmbench/engine/agronomy.ts:1033-1079` derives efficacy from product/hygiene/setup. A scout card can quote the profile cost and efficacy while the ledger posts a product-derived cost and efficacy that need not match.

**Exact fix.** In `createSprayWorkOrder`, derive the booked cost/efficacy from the selected `PEST_PROFILES` entry (or make `pestTreatmentDecision` read the same authoritative product price) so the advisory quote and posted charge reconcile; add a state-derived `profileId` on `effectData`.

**Regression — positive.** Scout a corn field with rootworm pressure, book the recommended spray, assert posted crop_protection debit equals the profile cost × acres.

**Regression — negative.** Submit a cheap product/rate that undercuts the profile cost and assert the gate rejects or records the variance instead of silently posting it.

## F-02 (High) — Live pest pressure is profile-agnostic

**Evidence.** `src/farmbench/engine/agronomy.ts#pestPressureComponents:421-461` seeds pressure from a `seed:field:crop` hash into the generic `src/farmbench/engine/pests.ts#advancePestPressure:22-51` call; `src/farmbench/engine/agronomy.ts#fieldPestQuality:464-529` and `src/farmbench/engine/agronomy.ts:1033-1079` never consult `PEST_PROFILES`. Corn rootworm, soybean aphid and waterhemp therefore have no entity-specific live pressure band at all, and the first-match disease profile is the only per-entity signal for diseases.

**Exact fix.** Thread the crop's `PEST_PROFILES` entry into `pestPressureComponents`/`fieldPestQuality` (e.g. an optional `profile` argument derived from `cropId`), and gate susceptible stages from `profile.susceptibleStages` instead of ignoring them.

**Regression — positive.** Run identical seed/field with rootworm and with gray_leaf_spot profiles and assert different insects/disease quality deltas.

**Regression — negative.** Assert a profile with `susceptibleStages` outside the current stage contributes zero pressure while the generic path still functions.

## F-03 (High) — Profile selection diverges between scouting and settlement (first-match shadowing)

**Evidence.** `src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop:84-107` sorts candidates by pressure component then ascending id: corn/soybean resolve to `waterhemp`, potato resolves to `potato_blackleg`, and `potato_pvy` is never surfaced. `src/farmbench/engine/crop-zones.ts#cropWeatherStress:1346-1355` and `src/farmbench/engine/crop-completion.ts:1770-1807` instead use insertion-order `.find`, so potato resolves to `potato_late_blight`. The agent is advised about one profile while settlement uses another.

**Exact fix.** Introduce one `profileForCropState(cropId, stage, components)` authority used by `pestProfileForCrop`, `cropWeatherStress` and `crop-completion`, with an explicit deterministic tie-break rule and provisional profiles excluded from settlement.

**Regression — positive.** Scout and harvest the same potato field and assert both name `potato_late_blight`.

**Regression — negative.** Assert no run can surface `potato_pvy` as the settled profile, and that an out-of-stage profile never gates a spray.

## F-04 (High) — Beneficial suppression is inert for single-guild releases

**Evidence.** `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression:177-189` takes `Math.min` of `beneficialSuppression` across every pest id for the crop. Corn has [corn_rootworm, gray_leaf_spot, waterhemp] and soybean has [soybean_aphid, white_mould, waterhemp], so a lacewing/lady-beetle release leaves at least one guild at factor 1 and the whole crop factor at 1. `src/farmbench/tools/registry/field-work.ts:471-475` uses the targeted `src/farmbench/engine/beneficials.ts#beneficialFieldFactor:135-159` instead, so scouting and settlement disagree.

**Exact fix.** Compute crop suppression from the released beneficials' target guilds against the active pressure components (weighted or max), not from a min over all published crop pest ids; use the same helper in `fieldPestSuppression` and scouting.

**Regression — positive.** Release lady beetles on an aphid-outbreak soybean field and assert live `fieldPestSuppression < 1` and higher harvested value.

**Regression — negative.** Release a beneficial with no matching target and assert the factor stays exactly 1 and cash is the only change.

## F-09 (High) — Both provisional potato diseases are shadowed and unsettled

**Evidence.** `src/farmbench/engine/pests.ts#PEST_PROFILES:184-217` contains both keys with the honest provisional comment, but `src/farmbench/engine/crop-zones.ts#cropWeatherStress:1346-1355` first-matches `potato_late_blight` and `src/farmbench/engine/crop-completion.ts:1733-1758` settles blight only; `src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop:84-107` surfaces blackleg but never PVY. Neither cost is charged.

**Exact fix.** Either add dedicated pressure channels keyed by `potato_pvy`/`potato_blackleg` with distinct stage windows, or label the advisory-only status in the tool output so scouting does not imply settlement.

**Regression — positive.** A PVY-favourable early potato stand surfaces PVY and applies its 0.3 loss band; negative: a run asserting either provisional key changes lot grade must currently fail, documenting the gap.

**Regression — negative.** See positive case; assert the neutral/unaffected path stays byte-identical.

## F-05 (Medium) — Under-dose and tank-mix resistance increments are ruleset-limited

**Evidence.** `src/farmbench/engine/agronomy.ts#fieldMoaResistance:318-328` hard-codes `underDosed:false` and `tankMixConflict:false`, so the standard whole-field path only compounds same-mode streaks. The real increments live in `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayOutcomeForCell:857-865` (realism_v1 zones). `RESISTANCE_UNDERDOSE_INCREMENT` and the +0.05 conflict are advertised unconditionally.

**Exact fix.** Derive `underDosed` from the completed spray's applied rate versus catalog label max rate in `fieldMoaResistance`, and derive `tankMixConflict` from `effectData.tankMixIds`, matching `sprayOutcomeForCell`.

**Regression — positive.** Complete two under-rate same-mode sprays and assert resistance rises by 0.15 + streak increment.

**Regression — negative.** Rotate mode with a full label rate and assert resistance stays at the streak floor.

## F-06 (Medium) — No pest observation alert

**Evidence.** `src/farmbench/engine/observe.ts#buildObservation:2170-2176` and `src/farmbench/engine/observe-alerts.ts (no pest-specific alert kind)` emit no pest-outbreak/threshold alert; the only decision text is `scout_field`'s `advice` string. An agent that does not call `scout_field` receives no pressure disclosure in the daily observation.

**Exact fix.** Add a `pest_pressure` alert kind in `observe-alerts.ts` sourced from persisted `stand.infectionPressure`/`scoutingHistory.treatment` with `enablingTool: 'scout_field'`, and feed it through `buildObservation`.

**Regression — positive.** Seed a high-pressure wet stand and assert the observation includes a pest alert with the enabling tool.

**Regression — negative.** Assert a dry, unscouted field emits no pest alert and the alert slice stays byte-identical for that field.

## F-07 (Medium) — Economic threshold gate is bypassable and not a settlement authority

**Evidence.** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:91-171` only evaluates a scouting record when one exists within 45 days and `treatment` is present; a direct `spray_field` with no scout passes the threshold gate even though `src/farmbench/engine/pests.ts#pestTreatmentDecision:419-475` is the advertised threshold authority.

**Exact fix.** Require a fresh scouting treatment for `spray_field` (or compute `pestTreatmentDecision` inline from state in `sprayThresholdBlock`) and reject with `SCOUT_REQUIRED` plus `enablingTool: 'scout_field'` when absent.

**Regression — positive.** Attempt a spray on an unscouted field and assert `SCOUT_REQUIRED` with no state change.

**Regression — negative.** Scout below threshold and assert `BELOW_ACTION_THRESHOLD`, then re-scout above threshold and assert booking proceeds.

## F-08 (Low) — Citation-location drift for pest symbols

**Evidence.** Prompts and `src/farmbench/engine/pests.ts#PEST_PROFILES:95-249`/lat docs cite `agronomy.ts#advancePestPressure`, `crop-completion.ts#sclerotiniaDiseasePressure` and a `mycotoxinRiskIndex` link to head blight. The symbols exist but are defined in `src/farmbench/engine/pests.ts#advancePestPressure:22-51`, `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure:257-278` and `src/farmbench/engine/drying.ts#mycotoxinRiskIndex:741-780` respectively; `mycotoxinRiskIndex` is storage-moisture driven, while head blight settles through `donRiskPct`.

**Exact fix.** Update the citing docs to link the defining symbols (`pests.ts#advancePestPressure`, `pests.ts#sclerotiniaDiseasePressure`, `drying.ts#mycotoxinRiskIndex`) and keep FHB's grade seat at `crop-completion.ts#...:1703-1732`.

**Regression — positive.** `lat check` resolves every cited symbol to its defining file.

**Regression — negative.** Remove the FHB `donRiskPct` branch and assert the FHB grade regression fails, proving the mycotoxin helper is not a substitute.
