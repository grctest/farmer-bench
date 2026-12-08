# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What verified

- Registration/phase for `get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance`, `get_soil_report`, `get_soil_status`, `get_nutrient_status`, `get_nitrogen_balance`.
- Read/builder parity through `authoritativeCreditedNRecommendation` (`observe.ts:787`, `registry-work-orders.ts:1484`).
- `nitrateCreditDecay` production caller (`registry-work-orders.ts:1457`).
- Uptake shapes consumed by `crop-nutrients.ts:201` and `spatial-nutrients-spray-health.ts:323`.
- Manure credit counted once via the shared recommendation function (`observe.ts:780-796`).

## What did NOT verify

- Whether a seed-42 365-day run reaches terminal state or is profitable.
- Nutrient mass-balance identity after a full season.
- Reachability of a manure source on the standard opening.
- The minified fallback schema rows (not inspectable without shell tooling).

## Queries used

```
grep "cornMRTNNitrogenBand|cornNitrogenRecommendation|...|betaUptakePeak" src/farmbench
grep "authoritativeCreditedNRecommendation|cornNitrogenRecommendation" src/farmbench
grep "get_corn_mrtn_n_rate_band|get_soybean_nitrogen_guidance|..." src/farmbench
grep "resolveAerationHumidity|..." (shared with persona 31)
```

## Evidence summary

| Class | Count |
|---|---|
| source-verified | stages 1-4, P29-01, prior-lead re-derivations |
| committed-artifact | none |
| runtime-probed | 0 |
| historical | V29-04 (re-derived resolved), "nitrateCreditDecay unwired" (contradicted) |

## Enhancement pass

Re-verified against current source (seed 42, current ruleset, "standard diversified farm", 365 days; **runtime not re-probed**):

- MRTN entry and handler: `observe.ts:686-697` (registered, `phase:'*'`), `:715` (`cornMRTNNitrogenBand`), `:787-796` (`authoritativeCreditedNRecommendation`), `:840-841` (`rateLbNPerAcre` returned).
- Schema reachability: `input-schema-fallbacks.ts:109-114` admits `previousCropId`/`previous_crop`/`fieldId`/`field_id`; `schemaWithExtraArgs` merges fallback keys (`schema-extras.ts:20-46`); no availability predicate (`registry.ts:747-771`).
- Read/write parity: builder uses the same function (`registry-work-orders.ts:1484-1492`) and `nitrateCreditDecay` (`:1453-1464`). The nitrate inputs differ: `observe.ts:764-773` uses `creditedKgHa` with a crop-stand-dependent freshness factor (`soil-test.ts:515-517`) while the builder always decays the measured value - NEW-01.
- Credit-band constants: `SOYBEAN_NITROGEN_CREDIT_BAND` (`nutrient-recommendations.ts:185-189`) and `ALFALFA_NITROGEN_CREDIT_BANDS` (`:222-226`) have no caller - NEW-02; the scalar credits are used at `:648` and `:620-623` via `legumeNitrogenCreditLbAc` (`:261-270`).
- Timing: `fallAnhydrousAllowed` `nutrient-timing.ts:22`, `wetSpringRetention` `:35`, `nitrateCreditDecay` `:129`, `splitNitrogenEfficacy` `:244`; consumed at `nutrient-recommendations.ts:357-364`, `work-order-planning.ts:72,426`, `crop-operations.ts:506`, `fertilizer.ts:38`.
- Uptake: `cropUptakeShapes` `crop-nutrients.ts:201`, `spatial-nutrients-spray-health.ts:323`; `cumulativeBetaUptake` `nutrient-demand.ts:617`, `betaUptakePeak` `:683`.

What could not be re-verified: terminal-state reachability, profit, nutrient mass balance and manure-source reachability on the opening - no dispatcher probe.

Queries used (grep/read only): `nitrateCreditDecay|authoritativeCreditedNRecommendation`; `splitNitrogenEfficacy|fallAnhydrousAllowed|wetSpringRetention|FALL_N_GATED`; `SOYBEAN_NITROGEN_CREDIT_BAND|ALFALFA_NITROGEN_CREDIT_BANDS`; `cropUptakeShapes|cumulativeBetaUptake|betaUptakePeak`; `soilTestNitrateCredit`.

Evidence classes: all enhancement claims source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical used as proof.
