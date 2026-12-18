# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Partially functional.** Core implement pairing is enforced; the advertised `transport_machine` operation is a dead end and the field-edge switch speed is the road rating, not the published 8 kph yard speed. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical `standard` opening (`utility_tractor_75` at condition 65 / 3,200 h, with `planter_8row` and `sprayer_pull_60ft` in the opening fleet); horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `configure_machine` registered once (order 47.5); field-work and scheduler verbs registered once. |
| Reachable | PASS | No availability predicate beyond phase; the opening fleet supplies the tractor and a 75 hp planter. |
| Executed | PASS | `checkMachineConfigure` runs in both the configure handler and activation; `machineCapabilityVerdict` is shared by activation and dispatch. |
| Effective | PARTIAL | Power ceiling is enforced, but `transport_machine` has no creator/settlement and switch distance uses 30 kph. |
| Observable and recoverable | PASS | `IMPLEMENT_INCOMPATIBLE` reasons name the hp shortfall; configure result reports switch hours/km and stamped ids. |
| Settled and durable | PASS | Attachment/header stamps persist on the machine and are read by dispatch. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; transport capability cannot be exercised end to end. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `configure_machine` (`configureMachineToolEntry`, order 47.5, action `configure`, phase `M/A/E`); `start_work_order` (scheduler order 11, accepts an arbitrary `operation` including `transport_machine`); `activate_work_order` (scheduler order 12); field-work verbs (`plant_field`, `spray_field`, ...). Generated configure schema admits `machineId`, `attachmentId`, `headerId`, `operation`, `options`, `seedPlateId`, `ballastKg`, `tyrePressureKpa`, `implementWeightKg`, `cropId`, `fieldId`, but not `subTask`, `actualLoadT`, `misuseOverride`, `applicationRateMmPerHour` or the combine setting keys (UT-M3). |
| Registration and availability predicate | `configureMachineToolEntry` is spread into `machineryToolEntries` (registered once); no `available()` predicate; phase `M/A/E` is the only gate. |
| Handler | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry.invoke`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`. |
| Engine mutation | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (power ceiling, implement capability, header mount, switch hours/km); `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` (fleet binding, power, crop scope); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (shared activation/dispatch verdict). Configure stamps `machine.attachmentId`, `machine.headerId` and `machine.configure.{attachmentId,headerId,...}`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` calls `machineCapabilityVerdict` for active dispatch (line ~1044), weather-paused resume (~1221) and the night resume plan (~1749). |
| Persisted state and invariants | `machine.attachmentId`, `machine.configure`, `machine.headerId`; `order.configuredAttachmentId`, `order.configuredHeaderId`; `order.switchHoursPending`, `order.totalDistanceKm`/`remainingDistanceKm`. No invariant bounds attachment ids beyond fleet references at binding time. |
| Observation | Configure result reports `attachChanged`, `headerChanged`, `switchHours`, `switchKm`, `plannedOnly`/`affectedOrderId`, `preWorkQuote`; `get_machinery_status` reports `attachmentId`, `headerId`, `configure`. |
| Ledger/NAV settlement | Factory options post `equipment`/`cash`; switch-labour hours accrue through `updateWorkerDay`; switch distance is added to the order, and switch hours are worked off inside the order's field hours. No separate cash for the switch trip. |
| Exact source symbols | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS` (0.5), `#HEADER_SWITCH_HOURS` (1), `#SWITCH_TRAVEL_KMH` (8), `#travelSpeedKphFor`, `#FALLBACK_TRAVEL_SPEED_KMH`; `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`. |
| Evidence class | Source-verified. |

## Entity-specific checks

- **Power ceiling.** `checkMachineConfigure` refuses when `nextAttachmentId` and `requiredPowerHp` are supplied and `powerHp < requiredPowerHp`. For `utility_tractor_75` (75 hp): `planter_8row` (75 hp), `sprayer_pull_60ft` (75), `baler_hay_equipment` (75), `roller` (75), `mulcher` (75), `stone_picker` (75), `lime_capable_spreader` (75), `mechanical_weeder` (75), `row_hoe` (75), `forage_cutter` (75), `tmr_mixer` (75) and `flower_cutter` (55) are admitted; `planter_16row` (150), `potato_planter_4row` (150), `potato_harvester_2row` (150), `chisel_plow_12ft` (150), `field_cultivator_15ft` (150), `subsoiler` (150) and `beet_defoliator_lifter` (200) are refused with `IMPLEMENT_INCOMPATIBLE`.
- **Catalog coverage.** `assertNoOrphanImplements` only requires *some* tractor to be powerful enough, so a 75 hp implement is legal even if the only tractor were weaker; the runtime binding gate is what protects the utility tractor.
- **Switch cost.** Hours are exactly 0.5 (attach) and 1 (header). Distance is `switchHours × travelSpeedKphFor(machine.equipmentId)`: for this tractor 0.5 × 30 = **15 km** and 1 × 30 = **30 km**, not the 8 kph yard basis (UT-M1). `SWITCH_TRAVEL_KMH` is only the fallback when the catalog is absent.
- **Compatible implement reaches a persisted outcome.** A `plant_field` order bound to the tractor + `planter_8row` passes the verdict and settles a persisted `cropStand` through `applyCropWorkOrderCompletion`; a spray settles `sprayRecords`/residue; a bale settles forage. These are not notice-only paths.
- **`transport_machine`.** The capability is catalogued on every tractor and in `EQUIPMENT_OPERATIONS`, and `WORK_ORDER_OPERATIONS` lists the operation, but no tool creates a transport order with a destination or effect, and `applyFieldOperationCompletion` has no `transport_machine` branch. `start_work_order { operation: 'transport_machine', fieldId }` can create one (it still requires a field id), the tractor can bind it, and it then burns fuel and accrues wear while settling nothing (UT-H4). It also consumes a truck slot in dispatch because `TRUCK_OPERATIONS` includes it, even when the bound machine is a tractor.
- **No silent over-tier bind.** The activation path refuses an over-tier implement through `resolveMachineBinding` + `checkMachineConfigure` even if configure was never called; dispatch re-checks through the shared verdict.

## Findings

- UT-H4 (transport_machine operation is a dead end), UT-M1 (switch travel uses the 30 kph road rating), UT-M3 (configure provider schema drops handler inputs), UT-M4 (unregistered configure codes can surface as HARNESS_ERROR) - see [findings-and-fixes.md](findings-and-fixes.md).
