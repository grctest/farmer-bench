# Gate 01 — Triggerable and reachable (canola)

Gate statement: Every canola omission (early frost/crusted seedbed, no hives, flowering drought/heat, no harvest by Aug 15, pod shatter, damp small-seed bin, false legume credit) is reachable through a public order or Night path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Plant/harvest/spray/store/hive orders registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration | Schemas exported | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Soil-temperature + crust gates admit penalised planting | `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` |
| Handler | Stand created with canola GDD/0.65 baseline | `src/farmbench/engine/phenology.ts#createCropStand` |
| Engine mutation | Crusting loss computed from rain/texture | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` |
| Scheduler/Night caller | Night advances GDD, pressure, spoilage | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand, hive contracts, oilseed lots persisted | `cropStand.cropId = canola` |
| Observation/alert | Crust/window alerts via planning path | `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` |
| Recovery action | Replant/hive/dry/dispose reachable | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Ledger/settlement | Seed/hive/N/fuel post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — crusting and pollination cases reachable.
Evidence class: source-verified.
