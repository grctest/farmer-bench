# Findings and fixes - Soybean aphid (`soybean_aphid`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper with no live caller is **not** an implemented loop, and runtime success is never inferred from source-only wiring.

Severity scale: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## V-01 - High - Prompt/design 'advisory-only' premise is stale for several helpers

**Evidence (source-verified).** Current source gives production callers to helpers the prompt treats as advisory-only: `pestLossBand` -> `pestSettlementEconomics` (`pests.ts:428-442`) -> `crop-completion.ts:2198` -> `lot.pestEconomics` (`:2331`); `pestTreatmentDecision` -> `pestObservationAlerts` (`pests.ts:389-393`) -> `observe-views.ts:2952`; `projectResistanceTrajectory` -> `agronomy.ts:333-338`; `economicThresholdPressure` -> `wildlife.ts:332-337,450-455`. Only `pestDegreeDayPressure` and `pestDailyGrowth` remain caller-free (see V-03). An audit that calls all five dead would be wrong.

**Evidence (committed-artifact).** `CHANGELOG.md:5` corroborates 'profile-authoritative pest settlement and alerts'; `lat.md/precision-agronomy.md:45-49` describes the live callers.

**Exact fix.** Update the design note and audit prompts to name the live callers; no engine change is needed for the caller wiring itself.

**Positive regression.** Harvest a pressured host and assert `lot.pestEconomics.profileId` is state-derived.

**Negative regression.** Assert no shipped code path labels `pestLossBand` or `pestTreatmentDecision` advisory-only.

## V-02 - High - 2200¢/acre profile treatment cost is not the spray cash charge

**Evidence (source-verified).** `PEST_PROFILES.soybean_aphid.treatmentCostCentsPerAcre = 2200` (`pests.ts:113-126`) is consumed only inside `pests.ts` by `pestTreatmentDecision:603`, `pestLossBand:778` and the settlement-economics record `pestSettlementEconomics:423-442`. A source-wide search finds no spray handler reading it; actual spray cash comes from product/rate through `spray_field` (`tools/registry/field-work.ts:181`). The advertised entity cost is advisory-only.

**Exact fix.** Feed `PEST_PROFILES.soybean_aphid.treatmentCostCentsPerAcre` into the spray settlement charge, or document it explicitly as an advisory estimate rather than a posted cost.

**Positive regression.** A treatment order posts exactly the profile-derived cost for an acre.

**Negative regression.** A caller-supplied efficacy/cost cannot alter the posted charge; state must reject or override it.

## V-03 - Medium - Degree-day band is advisory-only in the live settlement path

**Evidence (source-verified).** `pestDegreeDaysForDay` has one advisory caller (`field-work-advisory.ts:145`); `pestDegreeDayPressure` (`pests.ts:543-564`) and `pestDailyGrowth` (`:682-731`) have no caller at all. `degreeDayThreshold` has no consumer outside `pests.ts`. The live `fieldPestQuality` uses `advancePestPressure` with seeded fixed growth (`agronomy.ts:494-555`, `:617-633`), which never reads the profile band.

**Exact fix.** Use `profile.degreeDayThreshold` in `pestPressureComponents` (`agronomy.ts:516-535`) or label the band advisory-only in the scout tool description.

**Positive regression.** A pressured host field below the DD band shows no yield penalty.

**Negative regression.** A field above the band shows a persisted penalty derived from the profile band.

## V-04 - Medium - Fixed alert crop value misprices the economic threshold

**Evidence (source-verified).** `pestObservationAlerts` uses `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100,000` (`pests.ts:343`, `:392`), not a catalog-derived host value; `crop-completion.ts:2201` reuses the same constant for `pestEconomics`, so both the alert threshold and the booked economics use the proxy.

**Exact fix.** Replace the constant in `pestObservationAlerts` (`pests.ts:389-393`) and `crop-completion.ts:2201` with the catalog crop value used by settlement.

**Positive regression.** Alert threshold equals the settlement threshold for the same field.

**Negative regression.** Alert never recommends treatment below the state-derived economic threshold.

## V-05 - High - 20% maximum loss does not reach the lot grade for Soybean aphid

**Evidence (source-verified).** `fieldPestQuality` uses a fixed 0.55 (or 0.30 under outbreak) floor (`agronomy.ts:596-633`) and never reads `profile.maxYieldLossPct`; the insect path in `crop-completion.ts:2045-2083` applies `diseaseSeverityYieldFactor` only to disease hosts. `pestSettlementEconomics` books the 20% loss into `lot.pestEconomics` (`pests.ts:423-442`, `crop-completion.ts:2195-2202`, `:2331`), but that record does not multiply `settledValueFactor` (`:2160-2171`).

**Exact fix.** Apply `PEST_PROFILES.soybean_aphid.maxYieldLossPct` to `settledValueFactor` for host lots in `crop-completion.ts:2160-2171`, or derive the `fieldPestQuality` floor from the selected profile.

**Positive regression.** An untreated outbreak lowers the host lot value/grade versus a treated control.

**Negative regression.** A treated lot inside the label window keeps the efficacy-protected value; no caller label can forge it.

## Previously flagged items now fixed (do not re-report as open gaps)

Cross-checked against current source; these are **committed-artifact**/**source-verified** resolutions, not open findings.

- Profile-authoritative settlement and alerts are live: `pestLossBand` -> `pestSettlementEconomics` (`pests.ts:423-442`, `crop-completion.ts:2198`), `pestTreatmentDecision` -> `pestObservationAlerts` (`pests.ts:389`, `observe-views.ts:2952`), `projectResistanceTrajectory` -> `agronomy.ts:333-338`, and `economicThresholdPressure` -> `wildlife.ts:332,450` - **source-verified** and **committed-artifact** (`CHANGELOG.md:5`).
- `profileForCropState` (`pests.ts:264-311`) is the single first-match authority: it excludes provisional profiles from settlement, honours `susceptibleStages`, and keeps insertion order as the deterministic tie-break - **source-verified**.
- Beneficial suppression is live through `cropRelevantBeneficialSuppression` (`beneficials.ts:320-342`, `agronomy.ts:452`, `field-work.ts:1332`) and wildlife damage through `wildlifeFieldFactor` (`wildlife.ts:430`, `agronomy.ts:1171`) - **source-verified**.
