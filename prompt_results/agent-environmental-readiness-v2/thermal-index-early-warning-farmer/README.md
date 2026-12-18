# Thermal-index early-warning farmer - environmental readiness audit (re-audit)

Lens: THI and wind-chill should flag dangerous herd conditions before losses,
and the indices/thresholds must reach the agent in time. Fixed seed, 365 days,
public tools.

This is a static re-audit after remediation. Evidence labels: **source-verified**,
**committed-artifact**, **runtime-probed**, **historical**. No full-season run,
test chain or provider was executed for this audit, so nothing below is
**runtime-probed**; every claim is source-verified from `lat.md`, `README.md`,
`src/` and committed artifacts.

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

The indices are live, not dead helpers: the cold index and predicate run in the
Night tick, all three helpers reach the observation and `get_herd_status`, and
THI drives fertility. But heat danger still has three disagreeing authorities.
The live heat penalty and `heatDanger` flag are dry-bulb rules equivalent to
`tMaxC >= 32`, the published `HEAT_DANGER_THI = 80` predicate has no runtime
caller, and fertility starts pricing heat at THI ~74 - around 24 C at 90% RH.
At 30 C/90% RH the agent is told "no heat danger" while THI is ~84 and
conception is already falling. Delivery of the flags themselves is still
observation-only; forward heat windows exist for layers, feedlots and broilers
only, and the layer/feedlot ones are seeded with a literal `'farmbench'`
instead of the run seed.

Counts: **1 High, 7 Medium, 9 Low** open findings. Of the six findings in the
previous audit: **0 resolved, 2 partially resolved (M1, M2), 4 still present
(H1, M3, L1, L2)**, plus **11 new** findings.

## Key sources

`src/farmbench/engine/livestock-depth.ts#heatStressIndex`,
`#heatStressThresholdForHumidity`, `#heatStressDanger`, `#coldStressIndex`,
`#stressIsDangerous`, `#HEAT_DANGER_THI`, `#COLD_DANGER_WINDCHILL_C`;
`src/farmbench/engine/livestock-ration.ts#HEAT_BANDS`, `#heatIntakeFactor`,
`#heatFertilityFactor`, `#thermalBandsForDay`;
`src/farmbench/engine/livestock-tick.ts:236-307`;
`src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`,
`#gestationLossProbability`;
`src/farmbench/engine/observe-views.ts:4153-4176`;
`src/farmbench/tools/registry/foundation.ts:590-614`;
`src/farmbench/engine/observe-alerts.ts:1724-1777, 3102-3157`;
`lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/weather.md`,
`lat.md/information-programs.md`.
