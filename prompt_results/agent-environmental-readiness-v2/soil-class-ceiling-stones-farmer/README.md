# Soil-class ceiling stones farmer - environmental readiness audit (re-audit)

Lens: inherent soil grading - class yield ceilings, wet compaction, stone
damage and stale lime - sets a production ceiling no management can erase.
Fixed seed, 365 days, public tools.

This is a static re-audit after remediation. No tests, check chain or 365-day
simulation were executed.

Evidence labels: **source-verified** (read in current `src/`),
**committed-artifact** (checked-in docs/baselines), **runtime-probed** (none
in this audit), **historical** (previous report or prompt note).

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

The class ceiling is now genuinely applied on both planting paths: the
previous H1 (zoned harvest bypassing the class multiplier) is resolved by
moving the multiplier into `plantZone`, and `get_soil_report` publishes the
class multiplier plus its provenance.

The remaining problem is the other half of the lens. Every opening field is
zoned and `harvest_field` always routes a zoned field to the per-zone harvest
path, but that path (`settleZonedHarvest` -> `harvestZone`) never applies
`soilGradingQualityFactor`, never applies stone dockage to quantity and never
posts harvester stone damage. In addition, zoned `plant`/`till` commits never
write compaction, so wet-ground compaction accrues only through an unzoned
till, and zoned lime
mutates zone pH without consuming inventory, posting cost or stamping
`field.lime`.

Result: on the opening zoned farm only the class ceiling (stamped at
planting) and the potato/pumpkin bruise overlay settle. Compaction, stones and
stale lime are live in the whole-field code path, which a zoned field cannot
reach (an unzoned purchased field still can).

Counts: 1 Critical, 3 High, 5 Medium, 7 Low open; 1 previous finding resolved,
2 partially resolved, 3 still present.

## Key sources

`src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`,
`#SOIL_CLASS_YIELD_MULT`, `#compactionUplift`, `#compactionYieldFactor`,
`#stoneDamageProbability`, `#stoneBruiseDockagePct`, `#limeStaleStatus`,
`#LIME_STALE_DAYS_WITHIN_HORIZON`, `#limeStalenessYieldFactor`,
`#soilGradingQualityFactor`;
`src/farmbench/engine/crop-zones.ts#plantZone`, `#harvestZone`,
`#zoneHarvestYieldPerAcre`;
`src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`;
`src/farmbench/engine/scheduler/index.ts` (zoned D/E commit block);
`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
(grading factor, stone damage);
`src/farmbench/engine/crop-operations.ts#compactionAfterPass`,
`#applyLimeWorkOrder`;
`src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder`;
`lat.md/crops.md#Soil`, `lat.md/enterprise-economics.md#Varieties and soil grading`,
`lat.md/precision-agronomy.md#Soil testing`, `lat.md/land-water.md#Drainage`,
`lat.md/tool-domains.md#Schema fallbacks`.
