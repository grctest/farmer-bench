# Findings and fixes - Fusarium head blight (`fusarium_head_blight`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper with no live caller is **not** an implemented loop, and runtime success is never inferred from source-only wiring.

Severity scale: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## V-01 - High - Prompt/design 'advisory-only' premise is stale for several helpers

**Evidence (source-verified).** Current source gives production callers to helpers the prompt treats as advisory-only: `pestLossBand` -> `pestSettlementEconomics` (`pests.ts:428-442`) -> `crop-completion.ts:2198` -> `lot.pestEconomics` (`:2331`); `pestTreatmentDecision` -> `pestObservationAlerts` (`pests.ts:389-393`) -> `observe-views.ts:2952`; `projectResistanceTrajectory` -> `agronomy.ts:333-338`; `economicThresholdPressure` -> `wildlife.ts:332-337,450-455`. Only `pestDegreeDayPressure` and `pestDailyGrowth` remain caller-free (see V-03). An audit that calls all five dead would be wrong.

**Evidence (committed-artifact).** `CHANGELOG.md:5` corroborates 'profile-authoritative pest settlement and alerts'; `lat.md/precision-agronomy.md:45-49` describes the live callers.

**Exact fix.** Update the design note and audit prompts to name the live callers; no engine change is needed for the caller wiring itself.

**Positive regression.** Harvest a pressured host and assert `lot.pestEconomics.profileId` is state-derived.

**Negative regression.** Assert no shipped code path labels `pestLossBand` or `pestTreatmentDecision` advisory-only.

## V-02 - High - 2400¢/acre profile treatment cost is not the spray cash charge

**Evidence (source-verified).** `PEST_PROFILES.fusarium_head_blight.treatmentCostCentsPerAcre = 2400` (`pests.ts:157-171`) is consumed only inside `pests.ts` by `pestTreatmentDecision:603`, `pestLossBand:778` and the settlement-economics record `pestSettlementEconomics:423-442`. A source-wide search finds no spray handler reading it; actual spray cash comes from product/rate through `spray_field` (`tools/registry/field-work.ts:181`). The advertised entity cost is advisory-only.

**Exact fix.** Feed `PEST_PROFILES.fusarium_head_blight.treatmentCostCentsPerAcre` into the spray settlement charge, or document it explicitly as an advisory estimate rather than a posted cost.

**Positive regression.** A treatment order posts exactly the profile-derived cost for an acre.

**Negative regression.** A caller-supplied efficacy/cost cannot alter the posted charge; state must reject or override it.

## V-03 - Low - Degree-day helper pair is dead; the profile DD band itself is live for diseases

**Evidence (source-verified).** `pestDegreeDayPressure` (`pests.ts:543-564`) and `pestDailyGrowth` (`:682-731`) have no caller anywhere in `src/farmbench`, advisory or live. The profile threshold is *not* dead: `diseaseInfectionPressure` divides `degreeDays` by `profile.degreeDayThreshold` (`pests.ts:525-528`) and is called on the live night path (`crop-zones.ts:1500-1510`). The stale claim that this band is advisory-only for diseases is therefore resolved.

**Exact fix.** Either wire `pestDegreeDayPressure`/`pestDailyGrowth` into the advisory scout card or delete them; keep `diseaseInfectionPressure` as the single live consumer of `degreeDayThreshold`.

**Positive regression.** A wet host day with gdd below the band produces a lower persisted infectionPressure.

**Negative regression.** Removing the helper pair does not change any settlement result (proves they are dead).

## FH-01 - Medium - DON/mycotoxin consequence is barley-only

**Evidence (source-verified).** `crop-completion.ts:2001-2007` sets `donRiskPct` and `fusariumRejected` only when `crop.id === 'barley'`; winter wheat receives the `fusariumTimingAdjustment` grade/value (`:1994-2000`) but no `donRiskPct`, so `mycotoxinRiskIndex` (`drying.ts:791`) has no disease-derived input for wheat lots.

**Exact fix.** Populate `donRiskPct` for `winter_wheat` in `crop-completion.ts:2001-2007` and expose the resulting `mycotoxinRiskIndex` on the lot.

**Positive regression.** A wet unsprayed wheat head lot carries a DON risk field and sample/feed grade.

**Negative regression.** A label-compliant head spray inside the window does not carry the DON rejection.

## V-04 - Medium - Fixed alert crop value misprices the economic threshold

**Evidence (source-verified).** `pestObservationAlerts` uses `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100,000` (`pests.ts:343`, `:392`), not a catalog-derived host value; `crop-completion.ts:2201` reuses the same constant for `pestEconomics`, so both the alert threshold and the booked economics use the proxy.

**Exact fix.** Replace the constant in `pestObservationAlerts` (`pests.ts:389-393`) and `crop-completion.ts:2201` with the catalog crop value used by settlement.

**Positive regression.** Alert threshold equals the settlement threshold for the same field.

**Negative regression.** Alert never recommends treatment below the state-derived economic threshold.

## V-05 - Medium - Wetness threshold is partly consumed; settlement does not persist the selected profile id

**Evidence (source-verified).** `diseaseInfectionPressure` reads `profile.leafWetnessThresholdHours` (`pests.ts:529-533`) through `crop-zones.ts:1500-1510`, so the 15-hour band shapes the persisted `infectionPressure`. But harvest re-selects a profile via `profileForCropState` (`crop-completion.ts:2185-2194`) and the only override, `field.cropQuality.settledPestProfileId`, is read in `crop-completion.ts:2190-2192` and written nowhere in `src/farmbench`. The design note `lat.md/precision-agronomy.md:49` claims the state-derived id is used; current source does not support that claim.

**Exact fix.** Persist the profile id chosen in `crop-zones.ts:1486-1495` alongside `infectionPressure` (`agronomy.ts:1471-1473`) and read it in `crop-completion.ts:2185-2194`; correct the overclaim in `lat.md/precision-agronomy.md:49`.

**Positive regression.** A wet host day yields `infectionPressure` from the chosen profile and settlement names the same profile id.

**Negative regression.** A dry day below the wetness band produces no persisted pressure and no grade loss.

## Previously flagged items now fixed (do not re-report as open gaps)

Cross-checked against current source; these are **committed-artifact**/**source-verified** resolutions, not open findings.

- Profile-authoritative settlement and alerts are live: `pestLossBand` -> `pestSettlementEconomics` (`pests.ts:423-442`, `crop-completion.ts:2198`), `pestTreatmentDecision` -> `pestObservationAlerts` (`pests.ts:389`, `observe-views.ts:2952`), `projectResistanceTrajectory` -> `agronomy.ts:333-338`, and `economicThresholdPressure` -> `wildlife.ts:332,450` - **source-verified** and **committed-artifact** (`CHANGELOG.md:5`).
- `profileForCropState` (`pests.ts:264-311`) is the single first-match authority: it excludes provisional profiles from settlement, honours `susceptibleStages`, and keeps insertion order as the deterministic tie-break - **source-verified**.
- Beneficial suppression is live through `cropRelevantBeneficialSuppression` (`beneficials.ts:320-342`, `agronomy.ts:452`, `field-work.ts:1332`) and wildlife damage through `wildlifeFieldFactor` (`wildlife.ts:430`, `agronomy.ts:1171`) - **source-verified**.
- The 400-degree-day band is consumed by the live `diseaseInfectionPressure` (`pests.ts:527`, `crop-zones.ts:1500`) - **source-verified**; the stale V-03 Medium advisory claim is downgraded to Low dead-helper drift.
- `donAdjustedMycotoxinRisk` (`crop-quality.ts:1546`) is invoked inside `mycotoxinRiskIndex` (`drying.ts:791`), so a lot carrying `donRiskPct` cannot hide its DON risk in a cool bin - **source-verified**; only the wheat `donRiskPct` population remains open (FH-01).
