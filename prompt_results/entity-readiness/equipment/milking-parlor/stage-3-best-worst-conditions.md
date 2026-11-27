# Stage 3 — Best and worst conditions

**Stage verdict: Partially functional (helpers live, parlor unreachable).** `weatherWearMultiplier` really applies mud ×2.5, frozen ×1.6 and forced ×1.5, and weather/herd/tank state is persisted and observable. But those multipliers are only evaluated for machines with a progressed *field work order*; the parlor never has one, so clean/dry/level floors, muddy or icy entrances, broken vacuum, and heat/cold stress have no effect on a milking action.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 | Constants and composed multiplier | `src/farmbench/engine/machinery.ts:75-91,95-118` | source-verified |
| Weather context source | Field soil water/temperature + daily weather; `trafficOverride` from work-order `effectData` | `src/farmbench/engine/machinery-system.ts:97-140,168-180` | source-verified |
| Caller of multiplier for milking | None: `createMachinerySystem` only sees orders with `machineId`, `status:'active'`, `lastProgressTick === clock.ticks`; collect creates no order | `machinery-system.ts:159-203`; `src/farmbench/tools/livestock/registry-livestock.ts:664-1002` | source-verified (defect MP-09) |
| Broken vacuum / heat stress | No parlor-specific condition seam; `machineGrounded`/`outOfService` are not read by collect | `registry-livestock.ts:723-743`; `src/farmbench/engine/machinery.ts:401-403` | source-verified (defect MP-01) |
| Herd health / weather observability | `get_herd_status` care ages; `buildObservation` weather/dairy tanks; `get_machinery_status` freezing basis | `src/farmbench/engine/care.ts#careStatus`; `src/farmbench/engine/observe.ts:191-201,322-337`; `registry/machinery.ts:276-279` | source-verified |
| Forced milking is a chosen consequence | No `trafficOverride`/`force` argument on collect; penalty cannot be opted into | `registry-livestock.ts:664-700` | source-verified (defect MP-09) |
| Cold wear factor | `wearFactor = freezing ? COLD_WEAR_MULTIPLIER(2) : 0.5`, still gated on a work order | `machinery-system.ts:218,249` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock action=collect` accepts `product`, `unit`, `animalIds`, optional `tankTempC` (declared but echoed in `ignoredArgs` at `registry-livestock.ts:994-999`); it does not accept a weather/force argument. `get_observation`, `get_herd_status`, `get_machinery_status` are the read surface.
- **Registration / availability predicate.** `manage_livestock` available when a herd exists (`src/farmbench/tools/livestock/livestock.ts:18-19`); `get_machinery_status` is phase `*` (`registry/machinery.ts:184-187`).
- **Handler.** `collectLivestock` gates on parlor delivery, withdrawal, per-cow `saleGateForHerd`, SCC/temperature block, then mints a lot (`registry-livestock.ts:723-882`). It reads no weather, soil, floor, vacuum or heat/cold stress variable.
- **Engine mutation.** `weatherWearMultiplier` only reaches `applyMachineWear` in `createMachinerySystem` (`machinery-system.ts:180,232,249`) and in scheduler tillage settlement (`src/farmbench/engine/scheduler/index.ts:1578,1597`), both keyed to active work orders. Nothing in the collect mutation calls either helper.
- **Scheduler / Night caller.** `workWeatherContext` is built from `operatingOrder?.fieldId` (`machinery-system.ts:174-180`); with no order it is never built for the parlor. `applyFuelColdNotice` and cold-exposure notices are machinery-tick writes (`machinery-system.ts:299,1064-1136`).
- **Persisted state + invariants.** `MachineState` optional `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct` seams declared at `src/farmbench/engine/machinery.ts:45-55`; they remain absent for a parlor because no work order progresses it.
- **Observation / alert.** `observe-alerts.ts:921-946` surfaces cold-start, laid-up and mud-work alerts, but the mud alert requires `mudWorkHours >= 2`, which the parlor never accumulates. Pre-milking weather and floor state are visible only through generic weather/field reads.
- **Ledger / NAV settlement.** Forced bad-condition milking posts no extra wear/fuel charge; the collect ledger is identical in clean and muddy conditions (`registry-livestock.ts:917-929`).
- **Exact symbols / evidence class.** All **source-verified**; no source-derived claim that a dispatcher forced-milking call succeeds.
