# Gate 3 — Progressive and bounded

Repeated exposure and compound steps worsen under clamps with integer settlement and no instant reset. Evidence class: **source-verified**.

| Quantity | Progression | Bound | Authority |
|---|---|---|---|
| Thermal time | GDD from daily tMin/tMax above base | calendar | `phenology.ts#gddForDay`, `agronomy.ts#quarterlyCropGdd` |
| Daily quality | geometric product of stress channels | 0..1 | `phenology.ts#dailyQualityProduct` |
| Heat loss at flowering | per hot day | calibrated band | `timing-curves.ts#FLOWERING_HEAT_RULES`, `crop-zones.ts#floweringHeatGroup` |
| Frost kill | field frost-adjusted min vs hardiness, shelter/guard buffer | 0..1 survival | `crop-kill-gates.ts#evaluateCropKillGates`, `water-rights.ts#FROST_PROTECTION` helpers |
| Hail damage | regional × swath × field risk | 0..1 | `weather.ts#hailDamageForField` |
| Root frost exposure | 0.5% per sub-zero degree, capped 5% | 0..5% | `crop-quality.ts#rootFrostExposureLossPct` |
| Event magnitude | per-family bands, midpoint, ceiling 1.5 | ≤ 1.5 | `events-breadth.ts#eventMagnitude`, `#EVENT_MAGNITUDE_CEILING` |
| Compound factor | monotone in active events | capped 2 in loss math | `events-breadth.ts#eventLossCents` |
| Soil water | infiltration capped 50 mm, ET bounded by plant-available water | physical | `spatial/kernels.ts#waterCellTick`, `soil.ts#updateSoilWithFlux` |
| Tile blowout | seeded probability under drought suppressed to zero | 0..1 | `tile-drainage.ts#stormTileBlowoutProbability` |
| Pest pressure | weather-driven growth per tick | profile-scaled | `pests.ts#advancePestPressure` |
| Perennial block factor | juvenile/pruning/crop-load/biennial/injury | 0..1 bounded | `perennial-blocks.ts#perennialBlockFactor` |
| Deep compaction | 90% annual persistence disclosed | [0,1] | `soil-grading.ts#deepCompactionCarryover` (not applied to state, F10-02) |

Compounding is emergent, not an invented amplifier: each step settles against the state the previous step weakened, and the quality product multiplies. The doc states this explicitly (`weather-compound-disasters.ts:196-216`) and no hidden extra multiplier exists in settlement.

## Verdict

Gate 3 passes for boundedness and integer settlement. The campaign schedule's year truncation (F10-01) is a reachability defect, not an unbounded magnitude.
