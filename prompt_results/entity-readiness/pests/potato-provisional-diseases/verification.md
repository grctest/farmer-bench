# Verification — Potato PVY and blackleg (provisional) (`potato_pvy / potato_blackleg`)

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## What was read (current source, direct reads)

- `src/farmbench/engine/pests.ts` (full, 1–850): profiles, `profileForCropState`, `sclerotiniaDiseasePressure`, `pestObservationAlerts`, `pestSettlementEconomics`, pressure math and the five advisory helpers.
- `src/farmbench/engine/agronomy.ts` (300–480, 480–660, 930–990, 1100–1175, 1438–1472): `fieldMoaResistance`, `weedCompletionCharges`, `pestPressureComponents`, `fieldPestQuality`, nightly seedbank and pressure persistence.
- `src/farmbench/engine/crop-completion-harvest.ts` (790–905, 900–1110, 1109–1178): dedicated wheat/barley, potato, corn/soy and dry-bean harvest branches; `settledValueFactor`; `pestEconomics`.
- `src/farmbench/engine/crop-zones.ts` (1480–1529): `diseaseInfectionPressure` via `profileForCropState`.
- `src/farmbench/engine/crop-completion.ts` (interface at :99): `settledPestProfileId` declaration only.
- `src/farmbench/engine/application-constraints.ts` (:1420–1554): weed economics, blocking species, seedbank-after-control, resistance constants and update.
- `src/farmbench/engine/beneficials.ts` (:18–62, :260–368): target profiles, release gate and suppression math.
- `src/farmbench/engine/wildlife.ts` (:300–339, :455–509): economic threshold floor and `wildlifeFieldFactor`.
- `src/farmbench/engine/soil.ts` (`advanceWeedSeedbank`), `crop-quality.ts` (:1288–1332), `drying.ts` (`mycotoxinRiskIndex`), `observe-alerts.ts` (:1048–1068), `observe-views.ts` (:2693), `field-work-advisory.ts` (full advisory block), `state/invariants.ts` (:583–604), `scoring.ts`, `tick.ts`.
- `src/farmbench/tools/registry/field-work.ts` (:200–274, :441–695, :1339–1390), `field-work-resistance.ts` (:80–169), `registry.ts` (:270–359, :575–645), `observability.ts`, `field-work-advisory.ts`.
- `lat.md/precision-agronomy.md` (full), `CHANGELOG.md` (head), root `README.md`; `lat.md/tests/**`, `.cache/**`, `plans/`, `deferred/` excluded.

## Caller classification (source-verified)

| Helper | Production caller | Classification |
|---|---|---|
| `pestDegreeDayPressure` | none | advisory/dead |
| `pestDailyGrowth` | none | advisory/dead |
| `pestLossBand` | `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075` | live settlement |
| `pestTreatmentDecision` | `pests.ts#pestObservationAlerts:389`, `field-work-advisory.ts:163` | live advisory/alerts |
| `projectResistanceTrajectory` | `agronomy.ts#fieldMoaResistance:332` | live settlement input |
| `economicThresholdPressure` | `pests.ts:616`, `wildlife.ts:318` | live |
| `diseaseInfectionPressure` | `crop-zones.ts:1505`, `pests.ts:556` | live |
| `sclerotiniaDiseasePressure` | `crop-completion-harvest.ts:947`, `observability.ts:625,2580` | live |
| `weedSeedBankEntryAfterControl` | tests only (`crop-protection-harvest-settlement.test.ts:60-76`) | dead in production |
| `settledPestProfileId` | written only in two tests; read at `crop-completion-harvest.ts:1067` | unwired seam |

## Cross-checks performed

- Source mtimes confirm `agronomy.ts` (2026-11-28 18:50), `crop-completion-harvest.ts` (17:56), `crop-zones.ts` (17:44), `wildlife.ts` (18:49), `observe.ts` (17:21), `soil.ts` (18:51) and `field-work.ts` (19:05) were all modified **after** the predecessor pack (2026-11-28 04:51–04:55), so no predecessor claim was accepted without re-derivation.
- No duplicate tool registration: `registry.ts:635-645` throws on duplicate names at construction.
- No caller-supplied efficacy/cost argument exists in `spray_field` required/optional args (`registry.ts:281-285`, `field-work.ts:213-274`).
- `PEST_PROFILES` bands match the prompt values for this entity; provisional entries carry `provisional: true` and are excluded from settlement by `profileForCropState:294-295`.

## Checks deliberately not performed

- `bun test`, the full `lat check`/check chain, a dispatcher probe and any live model provider — the prompt forbids them without explicit operator authorization and the audit is source-only.
- No claim of runtime success is made. Source arithmetic is used only to establish dead callers, missing writers and mismatched bands.

## Verdict reconciliation

- Entity verdict: **Partially functional**; technical support partial, economics not demonstrated.
- Top findings: F06 High; F01 High; F02 High.
- Now-fixed items are listed in `findings-and-fixes.md` and are not counted as open gaps.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 4 resolved finding group(s), 1 still open (V-03/F03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
