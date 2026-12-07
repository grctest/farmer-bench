# Verification - flood waterlogging farmer

Method: static trace of the public tool surface and engine symbols in the current `src/` tree, plus the non-test `lat.md` docs. No live model provider was invoked and the season was not executed (the run would require the `bash` tool, which this audit is constrained not to use). Each finding cites a file and symbol that can be re-checked by grep/read.

## Re-checkable claims

- Drainage live path: `dailyTileDrainageMm` (`src/farmbench/engine/tile-drainage.ts:206`), `tileDrainageForSoilWater` (`:229`), consumed by `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:518`).
- Reopen: `tileReopensField` (`tile-drainage.ts:387`).
- Trafficability: `soilTrafficabilityReason` (`soil.ts:464`) reads only temperature and water/WFPS, not `pondDepthMm`.
- Playbooks: `INCIDENT_PLAYBOOKS.flood` (`src/farmbench/engine/emergency-response.ts:47`); tools `open_incident`/`respond_to_incident`/`get_incident_status` in `src/farmbench/tools/registry/emergency-response.ts`.
- Major flood: `majorFloodTrafficabilityDays` (`calibrated-weather.ts:473`) consumed only by `majorFloodDurationTicks` (`:477`), used at `src/farmbench/engine/events.ts:372`.
- Dead replant path: `applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:752`) called only by `replantFieldWorkOrderAlias` (`:769`), which has no registration.

## Not verified dynamically

- Profit of a drainage-and-response strategy on `--seed 1`. Requires running the season; recommended as a follow-up counterfactual (stage 6).
