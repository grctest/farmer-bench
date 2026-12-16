# Stage 6 - Heat at flowering

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - agronomy tick (no separate tool needed) |
| Reachable | Pass - stand reaches flowering through GDD/vernalization/photoperiod |
| Executed | Pass (source) - per-tick agronomy |
| Effective | Pass (source) - flowering heat reduces yield, not just a notice |
| Observable/recoverable | Pass - explain block limiter |
| Settled/durable | Pass (source) - stand quality persists |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Heat loss at flowering is a yield factor | `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | SV |
| Vernalization gates thermal advance | `src/farmbench/engine/phenology.ts#vernalizationProgress` | SV |
| Photoperiod gates thermal advance | `src/farmbench/engine/phenology.ts#photoperiodFactor` | SV |
| Daily quality product persists stress | `src/farmbench/engine/phenology.ts#dailyQualityProduct` | SV |
| Cool-season GDD modifier is applied | `src/farmbench/engine/phenology.ts#solarGddModifier` | SV |
| Maturity needs real chilling hours for winter crops | `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | SV |

## Trace

- Tool: none - engine tick.
- Availability: n/a.
- Handler mutation: stand stage/GDD/quality.
- Scheduler/Night: `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- Persisted state: stand `growthGdd`, daily quality product.
- Observation: `yieldLimiters` explain block.
- Ledger/NAV: harvest value.
- Rejection/recovery: n/a.

## Notes

The effect reaches the same persisted quality that harvest and the explain view read, so it is not cosmetic.
