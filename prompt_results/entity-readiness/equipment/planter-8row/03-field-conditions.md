# Stage 3 — Best and worst field conditions (`planter_8row`)

**Stage verdict: Fully functional.**

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `plant_field` accepts `trafficOverride` to force work; `get_field_status`/`get_observation` publish soil water, temperature, trafficability and a field weather outlook with an advisory forecast band. | `src/farmbench/tools/registry/field-work.ts#plant_field` (description line 296); `src/farmbench/engine/observe.ts#FieldObservation` (lines 1036–1069); `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Reachable | The agent can read conditions before committing: `soilWaterMm`, `soilTemperatureC`, `trafficable`, `trafficabilityReason`, weatherOutlook with `basis: 'advisory-forecast'` and `settlementInput: false`. | `src/farmbench/engine/observe.ts#FieldObservation`, `#buildObservation` | source-verified |
| Executed | Plant booking refuses an untrafficable field with `FIELD_NOT_TRAFFICABLE` unless `trafficOverride` is set; frozen-season work is paused at the machinery tick (`FROZEN_GROUND` notice); trafficability gates GDD advance. | `src/farmbench/tools/registry-work-order-planting.ts:886–896` (both legacy and zoned paths at 1840); `src/farmbench/engine/soil.ts#soilTrafficabilityReason`, `#isTrafficable` (call sites); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (lines 295–304, 531–539) | source-verified |
| Effective | `weatherWearMultiplier` = mud ×2.5, frozen ×1.6, forced ×1.5 (`FORCED_WORK_WEAR_MULTIPLIER`), applied via `applyMachineWear`. `terrainFuelUplift` charges mud +15% / frozen +5% / forced +10% on the power unit. Cold-season wear factor 4 (`COLD_WEAR_MULTIPLIER`) vs 0.5 mild. | `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#COLD_WEAR_MULTIPLIER`, `#MUD_WEAR_MULTIPLIER`, `#FROZEN_WEAR_MULTIPLIER`, `#FORCED_WORK_WEAR_MULTIPLIER`; `src/farmbench/engine/machinery-system.ts:438–440` | source-verified |
| Observable | `weatherWearDeltaPct`, `mudWorkHours`, `appliedWearMultiplier`, `freezingBasis` published on machine/observation; `FROZEN_GROUND` notice names `get_field_status`. | `src/farmbench/engine/machinery.ts#applyMachineWear`; `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (lines 778–779, 748–750); `src/farmbench/engine/machinery-system.ts:626–637` | source-verified |
| Settled | Extra wear reduces condition and recomputes resale through `withRecomputedResale`; fuel uplift posts through work-order fuel costs; no free stand on a refused order. | `src/farmbench/engine/machinery.ts#withRecomputedResale`; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (call site) | source-verified |
| Durable | Condition/resale/hours persisted across ticks; invariants bound condition 0..100 and ledger cash. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| `machineGrounded`/`GROUNDED_CONDITION` and trafficability refuse untrafficable `plant` | `machinery.ts#machineGrounded`, `GROUNDED_CONDITION=40`; `registry-work-order-planting.ts:886` | source-verified | Pass (`FIELD_NOT_TRAFFICABLE`) |
| `weatherWearMultiplier` mud 2.5, frozen 1.6, forced 1.5 | `machinery.ts#weatherWearMultiplier` | source-verified | Pass |
| Cold wear 4 vs mild 0.5 | `COLD_WEAR_MULTIPLIER`; `machinery-system.ts:438–440` | source-verified | Pass |
| Agent sees soil temperature, moisture, trafficability before committing | `observe.ts#FieldObservation` | source-verified | Pass |
| 6.1 m / 5 ac/h translate into a real work window | `equipment.json`; `registry-work-orders.ts:696–707` (published rate used as `areaRateAcH`) | committed-artifact + source-verified | Pass |

## Stage findings

- No open defect in this stage. The fact that the default zoned fields carry separate per-zone soils is handled by the zoned plant path (see stage 9 for the calibration/compaction caveat, which is not a field-condition gate failure).

Runtime behavior not re-probed.
