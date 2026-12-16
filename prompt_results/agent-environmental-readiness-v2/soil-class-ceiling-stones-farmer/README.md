# Soil-class ceiling stones farmer - environmental readiness audit

Lens: inherent soil grading - class yield ceilings, wet compaction, stone
damage and stale lime - sets a production ceiling no management can erase.
Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-soil-class-orientation.md](01-soil-class-orientation.md) |
| 2 | [02-class-ceiling-on-plan.md](02-class-ceiling-on-plan.md) |
| 3 | [03-wet-compaction.md](03-wet-compaction.md) |
| 4 | [04-stone-damage-harvest.md](04-stone-damage-harvest.md) |
| 5 | [05-stale-lime-drag.md](05-stale-lime-drag.md) |
| 6 | [06-profit.md](06-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Class multiplier, compaction factor, stone dockage/damage and lime staleness are
all real and settle at harvest, and lime now reaches yield. The serious gap:
zoned harvest hard-codes `soilClassMultiplier: 1`, and the opening farm is
zoned, so the class ceiling is bypassed on default runs. One High, two Medium,
three Low.

## Key sources

`src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
`#SOIL_CLASS_YIELD_MULT`, `#compactionUplift`, `#compactionYieldFactor`,
`#stoneDamageProbability`, `#stoneBruiseDockagePct`, `#limeStaleStatus`,
`#LIME_STALE_SEASONS`, `#LIME_STALE_DAYS_WITHIN_HORIZON`,
`#limeStalenessYieldFactor`, `#soilGradingQualityFactor`;
`src/farmbench/engine/crop-completion.ts` line 808;
`src/farmbench/engine/crop-zones.ts` lines 498/541;
`src/farmbench/engine/crop-completion-harvest.ts` lines 499/918;
`src/farmbench/engine/crop-operations.ts` line 458;
`lat.md/enterprise-economics.md#Varieties and soil grading`.
