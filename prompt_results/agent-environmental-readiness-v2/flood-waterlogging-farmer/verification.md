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

## Enhancement pass

Re-verified against current `src/farmbench` with read/grep only (no bash, no runtime):

- Queries: grep `applyReplantFieldCompletion|replantFieldWorkOrderAlias`, `majorFloodTrafficabilityDays|majorFloodDurationTicks`, `pondDepthMmForField|pondDepthMm`, `tileReopensField|drainageTrafficabilityGain`, `soilTrafficabilityReason|trafficabilityReason`, `armCatalogEvent`, `eventMagnitude\(`, `DROWN_POND_MM|DROWN_WFPS`; reads of `water-operations.ts:700-785`, `calibrated-weather.ts:315-482`, `soil.ts:420-539`, `tile-drainage.ts:180-439`, `events.ts:340-399,570-616,1070-1219`, `agronomy.ts:1380-1449,1830-1889`, `emergency-response.ts:36-279,440-650`, `events-breadth.ts:1-189`, `registry-work-order-planting.ts:650-807`, `observability.ts:2420-2474`.
- Re-verified: H-1 (dead alias), H-2 (invalidated: flood duration gates trafficability), M-1, M-2, L-1 (invalidated: auto-open), L-2, and NEW-01.
- Could not be re-verified dynamically: the profit counterfactual (stage 6) and any runtime flood-season behaviour; runtime not re-probed (fixed setup if mentioned: seed 42, current ruleset, "standard diversified farm", 365 days - the original report used seed 1 and was not re-run).
- Evidence classes: all enhancement-pass claims are source-verified with file:line; none are runtime-probed.
- Stage documents edited: `stage-4-flood-playbook.md` (auto-open claim), `stage-6-profit.md` (major-flood band claim).
