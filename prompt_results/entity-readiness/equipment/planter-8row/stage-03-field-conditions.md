# Stage 3 — Best and worst field conditions

**Stage verdict: Partially functional.** Trafficability and frost gates refuse a plant order non-destructively, and the agent can see soil temperature/trafficability before committing; mud/frozen/forced weather multipliers are live in the machinery tick. The frozen/crusted/compacted "worst case" is expressed mainly through the trafficable flag and wear/fuel multipliers, not a dedicated seedbed gate at the plant handler (seedbed quality is priced at settlement). All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| Untrafficable field refuses `plant_field` unless `trafficOverride:true` | `src/farmbench/tools/registry-work-order-planting.ts:532-534` | source-verified | Reachable / Observable |
| `trafficOverride` permits forced work and is carried into effectData/order, pricing extra mud wear+fuel | `registry-work-order-planting.ts:391`, `911`; `engine/scheduler/work-orders.ts:453-456`; `engine/machinery-system.ts:168-173`, `192-203` | source-verified | Effective |
| Weather wear multipliers: mud 2.5, frozen 1.6, forced ×1.5 | `src/farmbench/engine/machinery.ts:74-118` (`MUD_WEAR_MULTIPLIER`, `FROZEN_WEAR_MULTIPLIER`, `FORCED_WORK_WEAR_MULTIPLIER`, `weatherWearMultiplier`) | source-verified | Effective |
| Cold-season wear factor 2 vs 0.5 mild | `engine/machinery-system.ts:181`, `218`; `COLD_WEAR_MULTIPLIER` at `machinery.ts:83` | source-verified | Effective |
| Terrain fuel uplift mud 0.15 / frozen 0.05 / forced 0.1 | `machinery.ts:120-140` `terrainFuelUplift`; applied at `machinery-system.ts:193-202` | source-verified | Effective |
| Frost gate requires explicit override for tender crops, discloses failed-stand risk | `registry-work-order-planting.ts:962-1003`; `engine/water-rights.ts` `frostPlantingGate`/`FROST_TENDER_CROPS` | source-verified | Reachable |
| Soil temperature below the crop gate warns, and predicted zero germination rejects with `COLD_SEEDBED_ZERO_YIELD` + enabling tool | `registry-work-order-planting.ts:913-944` | source-verified | Observable |
| Agent sees `trafficable`, `soilTemperatureC`, `trafficabilityReason` before committing | `engine/observe.ts:512-533` `FieldObservation`; `engine/soil.ts` `soilTrafficabilityReason`, `isTrafficable` | source-verified | Observable |
| Seedbed quality at settlement uses depth/population/down-force and saturation | `engine/crop-interventions.ts:45-95` `plantingSeedbedFactor`, `downForceEstablishmentFactor`; consumed at `engine/crop-completion.ts:587-592` | source-verified | Effective |

## End-to-end trace

1. **Public tool / action + exact schema.** `plant_field` (`tools/registry/field-work.ts:88-112`) with `field_id`, `crop`, `seed_units`, optional `trafficOverride`, `frostOverride`, `forecastMinC`, `planterDepthIn`, `downForcePsi`; schema/required alternatives at `tools/registry.ts:262-266`, `414-427`.
2. **Registration / availability predicate.** As stage 2: `TOOL_REGISTRY` → `availableToolsForState` → dispatcher; field-work domain has no extra opening prerequisite.
3. **Handler.** `createPlantingWorkOrder` checks `field.trafficable` (532-534), cold seedbed (913-944), frost gate (962-1003), and records `trafficOverride` in effectData (911).
4. **Engine mutation.** Work order persists; scheduler advances acres; machinery tick derives `workWeatherContext` from field soil + weather (`engine/machinery-system.ts:97-140`) and applies wear/fuel multipliers (174-203).
5. **Scheduler / Night caller.** `runScheduler` (`engine/scheduler/index.ts:598-620`) and machinery `createMachinerySystem.run` (`machinery-system.ts:150-376`) run every tick; trafficOverride is read from `operatingOrder.effectData` (168-173).
6. **Persisted state + invariants.** `mudWorkHours`/`weatherWearDeltaPct` stamped on the machine by `applyMachineWear` (`machinery.ts:189-196`, declared at 45-54); work-order traffic flag persisted at `work-orders.ts:453-456`.
7. **Observation / alert.** `get_observation` FieldObservation exposes trafficability/soil temperature/reason; `COLD_SEEDBED_ZERO_YIELD` and `FROST_RISK` rejections name the next action.
8. **Ledger / NAV settlement.** Forced work raises wear and fuel burn; cost posted through scheduler fuel posting and machine condition/resale write-down (stages 5-6).
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | One `plant_field` surface; all weather args admitted by schema. |
| Reachable | Pass | Trafficability/frost/cold gates are non-destructive and disclose enabling actions. |
| Executed | Pass | Rejections return unmodified state; override path is recorded and priced. |
| Effective | Pass | Weather multipliers change wear and fuel on the bound machine. |
| Observable + recoverable | Pass | Soil temperature, moisture/trafficability and reasons are published. |
| Settled + durable | Pass | Condition/wear deltas persist through `withRecomputedResale`. |
| Repeatable + economical | Pass (technical) | Guard paths fail safely; not runtime-replayed. |

**Stage finding links:** none unique to this stage (F-02 affects the capacity window, F-03 the binding).
