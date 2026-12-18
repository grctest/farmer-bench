# Stage 3: Work enabled and compatibility

**Stage verdict: Fully functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `configure_machine` and work-order tools registered once, closed schemas |
| Reachable | PASS | operator/machine/field/capacity gates resolve from persisted state |
| Executed | PASS | work orders bind qualified resources or queue with activation path |
| Effective | PASS | 8 ac/h from catalog width/rate × `machineWorkRateFactor`; attach/travel hours accrue |
| Observable and recoverable | PASS | IMPLEMENT_INCOMPATIBLE/FUEL_REQUIRED/WRONG_FIELD codes + enabling tools |
| Settled and durable | PASS | order id keying, invariant on bound-machine uniqueness |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Configure tool:** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` persists attachment/header/installed options; `resolveFleetBinding` requires an owned fleet record and refuses out-of-service, grounded, laid-up, lease-expired, undelivered or overdue units.
- **Capability gate:** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` binds `mulch`/`terminate_cover` to the bound implement's catalog capabilities (lines 571–605), enforces `required_power_hp` against the tractor's `power_hp` (line 595–605), refuses laid-up/leased-past-term/grain-tank-full and (for these two ops) `FUEL_REQUIRED` when the unit has no fuel regime (lines 290–320). A bare tractor cannot claim a fleet-owned mulcher.
- **Configure math:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` refuses an underpowered unit (`IMPLEMENT_INCOMPATIBLE`, line 918–926), accrues `ATTACH_SWITCH_HOURS=0.5` (line 778), `HEADER_SWITCH_HOURS=1`, `SWITCH_TRAVEL_KMH=8` (lines 780, 783) via `switchHours`/`switchKm`; catalog `working_speed_kph` drives `travelSpeedKphFor` with `FALLBACK_TRAVEL_SPEED_KMH=8`.
- **Capacity:** `createOperationWorkOrder` derives field capacity from the bound implement's catalog row (echoing caller geometry in `ignoredArgs`); `acres_per_hour:8` is the published rate; `machineWorkRateFactor(condition)` scales it (1 at ≥70, 0.8–0.9 at 40–69, 0 below 40).
- **Operator/crew:** work orders bind an operator (`order.operatorId`) and compute crew hours; an unqualified/missing operator is rejected at activation and contractor hire (`hire_contractor`) is an external capacity substitute, not a management simulation.
- **Double-booking:** `assertStateInvariants` enforces unique bound machine ids (`boundMachineIds`) and unique machine ids; grounded/laid-up/leased-out units are excluded by `resolveFleetBinding` and `machineCapabilityVerdict`.
- **Scheduler/Night:** activation paths in `src/farmbench/engine/scheduler/index.ts`, zone commits via `zone-commit.ts#ZONE_COMMITTABLE_OPS` (mulch is committable; terminate_cover is D/E-gated). `runTick` closes each phase and asserts invariants.
- **Evidence class:** source-verified.

## Entity-specific checks

- 75 hp tractor admitted, an underpowered unit refused with `IMPLEMENT_INCOMPATIBLE`.
- 0.5 h attach and 8 kph travel accrue against the order (`checkMachineConfigure` returns `switchHours`/`switchKm`; travel uses catalog speed then fallback 8).
- A committed, leased-out, grounded or laid-up mulcher cannot be double-booked (invariant + binding gates).
- Both `mulch` and `terminate_cover` are real work orders, not notices.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
