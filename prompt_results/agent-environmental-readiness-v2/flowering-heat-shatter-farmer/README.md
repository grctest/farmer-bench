# Flowering-heat shatter farmer - environmental readiness audit

Lens: heat at anthesis cutting grain set, and late dryness driving shatter loss
before harvest. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-stage-tracking.md](02-stage-tracking.md) |
| 3 | [03-planting-steer.md](03-planting-steer.md) |
| 4 | [04-flowering-heat.md](04-flowering-heat.md) |
| 5 | [05-late-dryness-shatter.md](05-late-dryness-shatter.md) |
| 6 | [06-harvest-settlement.md](06-harvest-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The reproductive-stage machinery is live: stage-aware hot-day counting, graded
heat loss and kill, standing and harvest shatter, all carried into harvest
settlement. The defining thresholds are unreachable on the audit seeds, and the
graded heat loss collapses its calibrated band to a midpoint. One High, two
Medium, two Low.

## Key sources

`src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`, `#floweringHeatYieldFactor`,
`#shatterLossFactor`, `#standingShatterPct`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`, `#floweringHeatGroup`;
`src/farmbench/engine/agronomy.ts#createAgronomySystem`;
`src/farmbench/engine/crop-completion-harvest.ts` (shatter at lines 355-378,
823, 1537-1540); `src/farmbench/engine/phenology.ts#stageForGdd`;
`lat.md/crops.md#Planting timing and weather losses`.
