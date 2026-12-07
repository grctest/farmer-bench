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
