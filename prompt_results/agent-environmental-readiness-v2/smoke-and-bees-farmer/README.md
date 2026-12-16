# Smoke-and-bees farmer - environmental readiness audit

Lens: smoke days and wildfire should restrict forage and taint honey, and the
audit asks whether smoke/work-window flags reach apiary health, honey grade or
pollination at all. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-work-window-assessment.md](02-work-window-assessment.md) |
| 3 | [03-forage-restriction.md](03-forage-restriction.md) |
| 4 | [04-honey-taint.md](04-honey-taint.md) |
| 5 | [05-wildfire-events.md](05-wildfire-events.md) |
| 6 | [06-grain-only-smoke-damage.md](06-grain-only-smoke-damage.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The smoke chain reaches the bees: `forageIndex` applies a smoke factor, the colony
tick reads the work-window index (or an active wildfire event), and stored honey
accrues smoke taint that can force the processing grade. But the taint and the
storage age accrue on every phase tick (4x per day), in-field pollination
ignores smoke, and the apiary readout shows taint without the smoke index or
window. One High, three Medium, two Low.

## Key sources

`src/farmbench/engine/work-windows.ts#workWindowForDay`,
`#assessWorkWindow`, `#SMOKE_RESTRICT_INDEX`;
`src/farmbench/engine/events.ts#createEventSystem`,
`#WILDFIRE_SMOKE_INDEX`;
`src/farmbench/engine/apiary-quality.ts#forageIndex`, `#smokeForageFactor`,
`#smokeHoneyTaintRisk`, `#honeyGrade`;
`src/farmbench/engine/bees.ts#updateColony` (lines 1135-1140, 1288-1318);
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
`src/farmbench/engine/bin-entry.ts#recordBinEntry`;
`src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`;
`lat.md/weather.md#Work windows`, `lat.md/livestock.md#Apiary`.
