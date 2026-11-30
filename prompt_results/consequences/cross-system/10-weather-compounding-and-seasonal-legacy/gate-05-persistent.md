# Gate 05 — Persistent

Soil, water, pest, perennial, and repair-record stamps survive ticks, phases, and crop-year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Soil water | moisture and compaction survive ticks | src/farmbench/engine/soil.ts#updateSoilWithFlux |
| Compaction carryover | deep compaction persists by id | src/farmbench/engine/soil-grading.ts#deepCompactionCarryover |
| Carryover alert | alert id persists across seasons | src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts |
| Rotation memory | years-since-crop drives pressure | src/farmbench/engine/crop-quality.ts#yearsSinceCrop |
| Pathogen carry | pressure persists into later years | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure |
| Weed carry | weed pressure persists by rotation | src/farmbench/engine/crop-quality.ts#rotationWeedPressure |
| Perennial history | yield history survives removal choice | src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor |
| Repair records | tile and pipe repairs recorded once | src/farmbench/engine/tile-drainage.ts#applyTileBlowout |
| Pipe record | burst record not silently reset | src/farmbench/engine/water-rights.ts#burstPipeOutcome |
| NAV memory | legacy value priced in new year | src/farmbench/engine/scoring.ts#computeNav |

Verdict: Pass

Evidence class: source-verified
