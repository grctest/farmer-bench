# Stage 1 — Orientation (heat–milk cold chain)

## Intent

`lat.md/livestock.md`, `lat.md/weather.md` and `lat.md/observe.md`-adjacent tool domains promise that an agent sees bulk-tank temperature, cooling capacity and dump notices before saleable milk is lost, with the tools that can act on them.

## Verified implementation

- `buildObservation` (`engine/observe.ts:907-944`) declares `coolerWorking`, `coolerCapacityCPerTick`, `dumpShare`, `tankTempC`, plus the thermal fields `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold` (`:912-916`). `source-verified`.
- `projectHerdBlocks` (`engine/observe-views.ts:2228-2244`) publishes, for a dairy herd, `coolerWorking`, `coolerCapacityCPerTick` and a **graded** `dumpShare: tankDumpShare(herd.tankTempC ?? 3)`. `source-verified`.
- High-severity `dairy:*:WARM` / `dairy:*:COOLER` alerts are built in `engine/observe-alerts.ts:1311-1332`; `salesAlertEnablingTool` (`observe-alerts.ts:2341`, applied at `observe-views.ts:2969`) attaches `manage_livestock` so a text-only agent has a next step. `source-verified`.
- Forecast/sighting of heat is available through the weather projection consumed by `projectHerdBlocks` (thermal fields) and through the forecast-backed alerts at `observe-alerts.ts:1177-1184`. `source-verified`.

## Verdict

**Partial.** `buildObservation` gives an early cold-chain signal with enabling tools. The competing `get_herd_status` projection (`tools/registry/foundation.ts:514-522`) still reduces `dumpShare` to a binary `(tankTempC > 3 || cooler not working) ? 1 : 0`, so an agent reading that tool sees "dump everything" where the authoritative path sees a 0–1 graded loss. That is finding **F2**; fix by projecting through `tankDumpShare` as `observe-views.ts:2241` does.

## Agent-facing consequence

An agent that calibrates its response off `get_herd_status` cannot tell a 7 °C partial dump from a genuine full dump, and may over-react (or mis-price) the milk loss in its own plan.
