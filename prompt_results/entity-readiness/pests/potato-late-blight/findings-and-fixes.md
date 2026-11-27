# Findings and fixes - Potato late blight (`potato_late_blight`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

Severity scale: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable), Medium (partial mechanic, hidden state, agent friction), Low (localized doc/schema/helper drift).

## V-01 - High - Prompt/design 'advisory-only' premise is stale for several helpers

**Evidence (source-verified).** Current source gives production callers to helpers the prompt expects to be advisory-only: pestLossBand -> pestSettlementEconomics (pests.ts:428) -> crop-completion.ts:2198 -> lot.pestEconomics (:2331); pestTreatmentDecision -> pestObservationAlerts (pests.ts:389) -> observe-views.ts:2903; projectResistanceTrajectory -> agronomy.ts:333-338; economicThresholdPressure -> wildlife.ts:332-337,450-455. An audit that reports these as dead would be wrong; CHANGELOG.md:5 corroborates 'profile-authoritative pest settlement and alerts'.

**Exact fix.** Update the design note (lat.md/precision-agronomy.md) and audit prompts to describe the live callers; no engine change needed for the caller wiring itself.

**Positive regression.** Harvest a pressured host field and assert lot.pestEconomics.profileId equals the state-derived profile id.

**Negative regression.** Assert no code path labels pestLossBand or pestTreatmentDecision as having only advisory callers.

## V-02 - High - 4200¢/acre profile treatment cost is not the spray cash charge

**Evidence (source-verified).** PEST_PROFILES.potato_late_blight.treatmentCostCentsPerAcre = 4200 (pests.ts:172-186) is consumed only by pestTreatmentDecision (:603), pestLossBand (:778) and the settlement-economics record. No spray work-order handler reads it; grep of src/farmbench shows no caller outside pests.ts/wildlife.ts. Actual spray cash comes from product inventory/rate through spray_field (tools/registry/field-work.ts:142). The advertised entity cost is advisory-only.

**Exact fix.** Feed PEST_PROFILES.potato_late_blight.treatmentCostCentsPerAcre into the spray settlement charge in spray_field/crop-completion, or document it explicitly as an advisory estimate rather than a posted cost.

**Positive regression.** A treatment order posts exactly the profile-derived cost for an acre.

**Negative regression.** A caller-supplied efficacy/cost cannot alter the posted charge; current state must reject or override it.

## V-03 - Medium - Degree-day threshold (7.2/29 °C, 320 degree-days) is advisory-only in the live settlement path

**Evidence (source-verified).** pestDegreeDaysForDay and pestDailyGrowth are called from the advisory scout card (field-work-advisory.ts:145 and field-work.ts:450) and have no production settlement caller. fieldPestQuality derives pressure via advancePestPressure seeded growth (agronomy.ts:494-555,558-634), which never reads PEST_PROFILES.{e}.degreeDayThreshold.

**Exact fix.** Use profile.degreeDayThreshold in the live pestPressureComponents growth term (agronomy.ts:494-535) or mark the DD band advisory-only in the tool description.

**Positive regression.** A pressured field below {e} DD threshold shows no yield penalty.

**Negative regression.** A field above threshold shows a persisted penalty derived from the profile band.

## PB-01 - Medium - Provisional PVY/blackleg entries are correctly excluded from first-match infection

**Evidence (source-verified).** profileForCropState skips provisional profiles unless includeProvisional is true (pests.ts:294-296). PEST_PROFILES insertion order places potato_late_blight (:172-186) before potato_pvy (:192-206) and potato_blackleg (:207-222), so the deterministic potato infection path uses late blight. The advisory pestProfileForCrop sets includeProvisional: true (field-work-advisory.ts:100-103) but still ranks by pressure. This is a verified correct behaviour, recorded as a positive finding.

**Exact fix.** No fix required; add a regression asserting first-match determinism across profile additions.

**Positive regression.** A potato field with late-blight pressure resolves profileId = potato_late_blight.

**Negative regression.** A provisional-only field resolves to PVY/blackleg only when includeProvisional is requested.

## V-04 - Medium - Fixed alert crop value misprices the economic threshold

**Evidence (source-verified).** pestObservationAlerts uses PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100,000 (pests.ts:343,392) instead of a catalog-derived crop value, so the threshold disclosed in the alert is not the host crop's real value.

**Exact fix.** Replace the constant in pestObservationAlerts (pests.ts:389-393) with the catalog crop value used by settlement.

**Positive regression.** Alert threshold equals settlement threshold for the same field.

**Negative regression.** Alert never recommends treatment below the state-derived economic threshold.

## V-05 - Medium - Wetness threshold is only partly consumed by the live disease path

**Evidence (source-verified).** diseaseInfectionPressure reads profile.leafWetnessThresholdHours (pests.ts:529-533) via crop-zones.ts:1500, so 10 h leaf-wetness threshold reaches infectionPressure for hosts listed in PEST_PROFILES.potato_late_blight.cropIds. However the persisted pressure is overwritten by the first profile-for-crop choice and, for dry beans, sclerotiniaDiseasePressure reads the dry_bean_sclerotinia threshold instead (pests.ts:330).

**Exact fix.** Confirm the selected profile id is persisted alongside infectionPressure (agronomy.ts:1471-1473) so settlement uses potato_late_blight's own threshold rather than re-selecting by pressure.

**Positive regression.** A wet host day produces infectionPressure derived from the chosen profile threshold.

**Negative regression.** A dry day below threshold produces no persisted infectionPressure and no grade loss.
