# Stage 04 — Best and worst use — lime

**Verdict: Partial (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Correct rate/timing improves the intended variable | source-verified | agronomy.ts:1510, nutrient-demand.ts:760 (`phQualityFactor` / sufficiency in live quality) |
| Worst use has a penalty | source-verified | Worst use is surface application without incorporation: only ~30% pH credit now, remainder partially credited by a tillage pass (crop-operations.ts:432-479,1433-1469); no P/K-style runoff threshold applies |
| Penalty is observable | source-verified | observe-views.ts:1799 (runoff readout), observe-alerts.ts advisories |
| Guard rail partly caller-declared | source-verified | registry-work-order-lime.ts:158-168 (incorporationPlanned) |

## Trace

- Good use: a sufficient incorporated rate lifts pH toward 6.8 and `phQualityFactor` reaches 1 for pH in [6,7] (soil.ts:672-697; agronomy.ts:1510).
- Worst use: Worst use is surface application without incorporation: only ~30% pH credit now, remainder partially credited by a tillage pass (crop-operations.ts:432-479,1433-1469); no P/K-style runoff threshold applies.
- The penalties are persisted/observable through field status and alerts, but the triggers are partly self-declared: surface-vs-incorporated is an order-time flag rather than a verified field operation (F-I4).

No runtime probe.
