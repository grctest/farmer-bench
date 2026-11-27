# Stage 04 — Best and worst use — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Partial (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Correct rate/timing improves the intended variable | source-verified | agronomy.ts:1510, nutrient-demand.ts:760 (`phQualityFactor` / sufficiency in live quality) |
| Worst use has a penalty | source-verified | Excess above PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12 and POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90 loses up to 8% of pool on heavy rain (soil.ts:1238-1285); live in agronomy-field-weather.ts:302 and observe-views.ts:1799 |
| Penalty is observable | source-verified | observe-views.ts:1799 (runoff readout), observe-alerts.ts advisories |
| Guard rail partly caller-declared | source-verified | nutrient-timing.ts:340-353 (`isFertilizerProductExpired`) |

## Trace

- Good use: correct N rate moves into the soil pool and is drawn by the beta uptake curve (`cumulativeBetaUptake`, nutrient-demand.ts), with `nutrientSufficiency` feeding live quality.
- Worst use: Excess above PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12 and POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90 loses up to 8% of pool on heavy rain (soil.ts:1238-1285); live in agronomy-field-weather.ts:302 and observe-views.ts:1799.
- The penalties are persisted/observable through field status and alerts, but the triggers are partly self-declared: expiry is a caller label with an override, and no hard upper rate bound exists (F-I1, F-I2).

No runtime probe.
