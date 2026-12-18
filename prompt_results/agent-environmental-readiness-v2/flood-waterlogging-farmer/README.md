# Flood waterlogging farmer - environmental readiness audit (re-audit)

Lens: prolonged rain ponds fields, blocks fieldwork and drowns crops, with
drainage and flood playbooks deciding recovery. Fixed seed, 365 days, public
tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe was run in this
re-audit**: no tests, check chain or season simulation were executed. Every
claim below is from reading current `src/`, `lat.md/` and committed tests; the
repo's uncommitted remediation changes in the working tree are included where
they matter.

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

The core loop is live: rain moves soil water, a rolled flood opens a real
incident, work is blocked while it is active, young stands drown, failed stands
can be replanted or terminated, and incident losses settle through the ledger.
Pond depth is now persisted and readable, and the tile-drainage over-application
(the old stage-3 High) is fixed in the working tree with `hours: 6`.

The loop still has two High defects: the calibrated major-flood band (14-21
zero-trafficability days) never reaches the natural flood (12 ticks), and the
water-ops replant seam has no production caller. The re-audit also found that
tiled-field pond depth is structurally zero (wet-spot fractions are never set),
the flood hazard is not coupled to rainfall or to its magnitude band, the
playbook "pump" action is a paid no-op, tile drainage is bypassed while a flood
is active, a drowned stand gets no alert or drown-specific replant advice, and
a Night-onset flood damages assets before any response is possible.

Counts: of the 7 prior findings, 1 resolved (L2) and 6 still present. 11 new
findings (6 Medium, 5 Low). Open total: 2 High, 9 Medium, 6 Low. No Critical.

## Key sources

`src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`,
`#drainedWaterloggingFactor`, `#tileReopensField`, `#pondDepthMmForField`,
`#wetSpotPondingDays`; `src/farmbench/engine/soil.ts#updateSoilWithFlux`,
`#isTrafficable`, `#soilTrafficabilityReason`, `#pondingMmFromRunoff`;
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
`src/farmbench/engine/agronomy.ts` (flood gate, kill-gate call, zone pass);
`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`,
`#applyPlaybookAssetEffect`, `#advanceIncidentsNight`;
`src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood`,
`#applyFloodAssetExposure`; `src/farmbench/engine/events.ts#armCatalogEvent`,
`#createEventSystem`; `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`;
`src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks`,
`#majorFloodTrafficabilityDays`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`;
`src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`;
`lat.md/land-water.md#Drainage`, `lat.md/weather.md#Field weather`,
`lat.md/crops.md#Crop development`.
