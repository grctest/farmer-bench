# Stage 2 — Best and worst assignment and working conditions

This stage checks that legal loads with a rested driver bind, and that a sub-skill driver, an out-of-exemption haul, an overloaded truck, or a frost-season axle violation are each rejected specifically, with queue wait and fuel reserve visible before commitment.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Skill ≥ 0.5 gate on haul binding | source-verified | `tools/registry-work-order-activation.ts:253-263`; `engine/scheduler/index.ts:160-161,293-305` | Pass |
| CDL/exemption gate on haul binding | source-verified | `tools/registry-work-order-activation.ts:266-310`; `engine/task-assignments.ts:262-304` | Pass in form |
| `FARM_CDL_EXEMPT_MILES = 150` applied to distance | source-verified | `engine/task-assignments.ts:174`; `engine/task-assignments.ts:263-271` | Pass (but see LOG-002) |
| Exemption radius forgeable by caller | source-verified | `tools/registry/labor.ts:271-285,358`; `tools/registry-work-order-activation.ts:286-291` | **Fail — LOG-002** |
| Overload / axle / GVW rejection | source-verified | `engine/calibrated-livestock.ts:439-490`; `engine/elevator.ts:27-35,50-68`; `engine/machinery.ts:4-8` | **Fail — LOG-001** |
| Queue wait visible before commit | source-verified | `tools/registry/logistics.ts:491-611` (`get_elevator_matrix`), `712-716` (`haul_load`) | Pass |
| 5 L fuel reserve visible before commit | source-verified | `tools/registry/machinery-logistics.ts:324-328,458-465`; `engine/machinery.ts:818-905` | Pass |

## Full trace

**Public tool/action + exact schema.** `get_elevator_matrix` (read-only, `phase '*'`, `tools/registry/logistics.ts:491-611`) previews ranked destinations with `queueWaitHours`, `queueIdleCostCents`, `transportCostCents` and settlement lines. `haul_load` (`tools/registry/logistics.ts:617-851`) accepts `fieldId`, `lotId`, `bushels`/`qty`/`quantity`, `dest`, `machineId`, `operatorId`. Generated closed schema keys include `fieldId`, `lotId`, `bushels`, `dest`, `machineId`, `operatorId`, `distanceKm` (source-verified in `input-schema-fallbacks.json`). `activate_work_order` accepts `id`, `machineId`, `operatorId`, `distanceKm`, `distance_km`.

**Registration / availability.** Single registration of each; `logisticsToolEntries` at `tools/registry.ts:147`; scheduler tools at `tools/registry/scheduler.ts`. `haul_load` phase `M/A/E`; no `available` predicate but handler requires a field, lot, same-day booking and cash.

**Handler.** `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:60-697`) enforces: machine serviceable/delivered (107-141), operator exists and is employed (150-157), fatigue/injury (193-215), spray certification (216-252), **haul skill ≥ 0.5** (253-263), **CDL/exemption** (266-310), REI/label gates (311-421), capacity binding (571-609). Distance is caller-supplied when present, otherwise from `order.effectData.dest` via `haulDistanceKmForDest` (274-285), and `exemptMiles` from `workerSeams.cdlExemptMiles` else `FARM_CDL_EXEMPT_MILES` (286-291).

**Engine mutation.** `cdlGateForHaul` (`engine/task-assignments.ts:274-304`) calls `evaluateWorkSafety` (`engine/safety.ts`) with `cdlRequired: !haulWithinCdlExemption(distanceKm, exemptMiles)`. `TRUCK_PAYLOAD_SHORT_TONS = 25` and `TRUCK_PAYLOAD_LB` (`engine/elevator.ts:27-35`) are consumed only by `truckCapacityBu`/`truckLoadsForBushels` (50-68) to compute a *number of loads*, not to reject a load. `CALIBRATED_MACHINERY.grossVehicleWeightLb = 80_000`, `springFrostAxleLimitLb.max = 15_000`, `axleLimitLb()` and `springFrostRestrictionsActive()` (`engine/calibrated-livestock.ts:439-490`) are imported by `engine/machinery.ts:4-8` but have **no live call site** (LOG-001).

**Scheduler / Night caller.** `runScheduler` re-checks qualification every tick (`engine/scheduler/index.ts:513-547`) via `operatorQualifiedForOperation` (239-307); truck slots gate haul dispatch (730-738). Night fuel draw uses `fuelBurnAgainstReserve` (`engine/machinery.ts:912-932`) from `createMachinerySystem` (`engine/machinery-system.ts:253-258,276-288`).

**Persisted state + invariants.** `WorkOrderState.effectData` for `haul_grain` carries `lotId`, `bushels`, `dest` (`engine/scheduler/work-orders.ts:177`); validated for non-negative finite values by `invariants-foundation.ts:796-798`. No weight/axle field exists to persist or validate.

**Observation / alert.** Queue wait and cost in `get_elevator_matrix`/`haul_load` data; fuel reserve in `get_machine_status` (`tools/registry/machinery.ts:260-273`) and `refuel` data. No alert exists for overload or frost-axle breach because no gate can fire.

**Ledger / NAV settlement.** Freight posts at `haul_load` (`tools/registry/logistics.ts:788-804`); queue idle cost and shrink/drying settle at `settle_elevator` (`tools/registry/logistics.ts:1065-1079,1099-1126`). No weight-based fee or fine can post.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Partial · Effective **Fail (LOG-001, LOG-002)** · Observable Partial · Settled Partial · Repeatable Not re-probed.

**Stage verdict: Partially functional.** Skill and queue/fuel visibility are live; the three advertised weight laws have no enforcement and the CDL exemption is caller-controlled.
