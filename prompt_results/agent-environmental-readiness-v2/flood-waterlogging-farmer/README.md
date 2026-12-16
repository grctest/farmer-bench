# Flood waterlogging farmer - environmental readiness audit

Lens: prolonged rain ponds fields, blocks fieldwork and drowns crops, with
drainage and flood playbooks deciding recovery. Fixed seed, 365 days, public
tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-drainage-trafficability-orientation.md](01-drainage-trafficability-orientation.md) |
| 2 | [02-rainfall-ponding.md](02-rainfall-ponding.md) |
| 3 | [03-tile-relief-reopening.md](03-tile-relief-reopening.md) |
| 4 | [04-flood-playbook-response.md](04-flood-playbook-response.md) |
| 5 | [05-replant-or-writeoff.md](05-replant-or-writeoff.md) |
| 6 | [06-profit.md](06-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Ponding, trafficability and drainage are live and connected; tile genuinely
reopens fields and reduces waterlogging stress. The calibrated major-flood band
does not drive the natural flood event, and the replant completion seam is dead
in production. The drown kill gate is instantaneous. Two High, two Medium, two
Low.

## Key sources

`src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`,
`#drainedWaterloggingFactor`, `#tileReopensField`, `#pondDepthMmForField`;
`src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`;
`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`,
`#applyPlaybookAssetEffect`; `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`;
`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
`src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks`,
`#majorFloodTrafficabilityDays`; `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`;
`lat.md/land-water.md#Drainage`, `lat.md/crops.md#Crop development`.
