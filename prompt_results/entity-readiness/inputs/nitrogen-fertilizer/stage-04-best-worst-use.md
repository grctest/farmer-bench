# Stage 04 — Best and worst use — fertilizer-n

**Verdict: Partial (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Correct rate/timing improves the intended variable | source-verified | agronomy.ts:1510, nutrient-demand.ts:760 (`phQualityFactor` / sufficiency in live quality) |
| Worst use has a penalty | source-verified | N does not use the P/K runoff thresholds; its worst-use penalties are split-N efficacy, urea incorporation efficacy, acidification and leaching (nutrient-timing.ts, crop-operations.ts:251-275) |
| Penalty is observable | source-verified | observe-views.ts:1799 (runoff readout), observe-alerts.ts advisories |
| Guard rail partly caller-declared | source-verified | nutrient-timing.ts:340-353 (`isFertilizerProductExpired`) |

## Trace

- Good use: correct N rate moves into the soil pool and is drawn by the beta uptake curve (`cumulativeBetaUptake`, nutrient-demand.ts), with `nutrientSufficiency` feeding live quality.
- Worst use: N does not use the P/K runoff thresholds; its worst-use penalties are split-N efficacy, urea incorporation efficacy, acidification and leaching (nutrient-timing.ts, crop-operations.ts:251-275).
- The penalties are persisted/observable through field status and alerts, but the triggers are partly self-declared: expiry is a caller label with an override, and no hard upper rate bound exists (F-I1, F-I2).

No runtime probe.
