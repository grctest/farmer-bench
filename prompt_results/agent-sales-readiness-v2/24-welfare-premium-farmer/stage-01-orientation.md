# Stage 1 - Orientation

Does `buildObservation` show welfare score, the 65/50 thresholds and sale terms before marketing?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Welfare view | `score`, `band`, `premiumMultiplier`, `eligible` | `src/farmbench/engine/observe-alerts.ts:3077-3104` | source-verified |
| Premium floor constant | `WELFARE_PREMIUM_FLOOR = 65` | `src/farmbench/engine/livestock-welfare.ts:27` | source-verified |
| Minimum standard constant | `WELFARE_MINIMUM_STANDARD = 50` | `src/farmbench/engine/livestock-constants.ts:7` | source-verified |
| Sale terms | product prices and channels via market quote tools | `src/farmbench/tools/registry/quotes.ts:283-339` | source-verified |

## Trace

The observation publishes the welfare score, its band, the resulting premium multiplier and
whether the herd is eligible. The literal 65 and 50 thresholds are not printed; the agent must
infer them from the band/multiplier.

## Verdict

Fully functional. Threshold visibility is a Low gap (F24-3).
