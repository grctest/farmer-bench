# Thermal-index early-warning farmer - environmental readiness audit

Lens: THI and wind-chill should flag dangerous herd conditions before losses,
and the indices/thresholds must reach the agent in time. Fixed seed, 365 days,
public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-heat-index.md](02-heat-index.md) |
| 3 | [03-cold-index.md](03-cold-index.md) |
| 4 | [04-danger-flags.md](04-danger-flags.md) |
| 5 | [05-delivery.md](05-delivery.md) |
| 6 | [06-response.md](06-response.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The indices are live (tick, breeding, observation, foundation read), not dead
helpers. The heat-danger rules disagree: `stressIsDangerous(..., 'heat')` uses
a fixed THI 80 that no heat decision uses, while the tick/breeding use a
humidity-derived temperature band. Delivery is observation-only without an
enabling tool. One High, two Medium, two Low.

## Key sources

`src/farmbench/engine/livestock-depth.ts#heatStressIndex`,
`#heatStressThresholdForHumidity`, `#heatStressDanger`, `#coldStressIndex`,
`#stressIsDangerous`, `#HEAT_DANGER_THI`, `#COLD_DANGER_WINDCHILL_C`;
`src/farmbench/engine/livestock-tick.ts` (line 237);
`src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`;
`src/farmbench/engine/observe-views.ts` (lines 4145-4160);
`src/farmbench/tools/registry/foundation.ts` (lines 570-585);
`lat.md/livestock-systems.md#Welfare and husbandry`.
