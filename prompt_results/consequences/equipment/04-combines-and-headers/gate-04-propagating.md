# Gate 4 — Propagating

**Gate verdict: PASS for machine/header/order/capacity propagation; the tank-full and spill propagations cannot occur.**

## Propagation paths (source-verified)

| From | To | Mechanism | Source |
|---|---|---|---|
| Combine or header breakdown | Same harvest order | `broken` set via `workingMachineId`/`workingHeaderMachineId` → order paused | [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Header break | Header condition falls independently of combine | `headerBreakageHazard(hours)` keyed by header machine id | same, [[src/farmbench/engine/machinery.ts#headerBreakageHazard]] |
| Wrong header | Order refusal or priced loss | `headerMismatchAtOrder`, `headerMismatchOutcome` | machine-capability, harvest |
| Rock ingestion | Machine downtime | `applyHarvestDowntime` sets `outOfService` + `readyTick`; next order refuses until cleared | [[src/farmbench/engine/harvest.ts#applyHarvestDowntime]] |
| Wet lot | Storage and later sale | wet-holding clock, storage-quality state, mycotoxin risk | [[src/farmbench/engine/drying.ts]] |
| Bin full | Harvest capacity | `unload_grain` returns `TANK_CAPACITY`; `GRAIN_TANK_FULL` gate blocks activation only when the tank seam exists | machinery-logistics, machine-capability |
| Header/combine slot | Shared crew | resource-holding statuses; contractor fallback | scheduler |
| Failed header | Other orders | attachment machine out-of-service check in the shared verdict | machine-capability |
| Grain path cleanout | Specialty programme claim | **not propagated**: no writer, no harvest caller | [[src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor]] |

## Evidence

Source-verified. No runtime probe.
