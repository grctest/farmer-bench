# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `configure_machine` single entry; schemas/capabilities from catalog |
| Reachable | PASS | no domain prerequisite; gates read persisted fleet/catalog |
| Executed | PASS | `checkMachineConfigure` → persisted `configure`/`attachmentId` + switch time |
| Effective | PASS | implement capability/power gate; planter outcome persists in the stand |
| Observable and recoverable | PASS | `IMPLEMENT_INCOMPATIBLE` with reason and enabling tool |
| Settled and durable | PASS | switch hours/distance stamped on bound work order; options posted once |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`configureMachineToolEntry` (`src/farmbench/tools/registry/machinery-configure.ts:145`) resolves the power unit and attachment from catalog (`catalogMachines`), validates fleet binding via `resolveFleetBinding` (`:46`: refuses out-of-service, grounded, laid-up, lease-expired, undelivered, due-service), then calls `checkMachineConfigure` (`src/farmbench/engine/machinery.ts:849`) with `powerHp` from the tractor row and `requiredPowerHp` from the implement row. The power clause (`:913-927`) refuses `powerHp < requiredPowerHp` with `IMPLEMENT_INCOMPATIBLE`; the T3 `beet_defoliator_lifter` (200 hp) is therefore refused by the 150-hp tractor, while 150-hp T1/T2 planters/tillage/potato kit pass. Header `mount: combine` is a hard runtime refusal (`:943-954`), and crop scope is checked at configure and at activation (`machine-capability.ts#machineCapabilityVerdict:803-828`).

Switch cost: `ATTACH_SWITCH_HOURS = 0.5`, `HEADER_SWITCH_HOURS = 1`, `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:778-783`); `checkMachineConfigure` computes `switchHours`/`switchKm` using `travelSpeedKphFor` (`:807`, catalog 30 kph for this tractor). `configure_machine` stamps the switch distance/hours onto a bound live work order (`machinery-configure.ts:726-781`) and records `attachmentId`/`configure` (`:645-688`). Factory options with capability requirements fail closed (`:449-467`). The implement drives a persisted outcome: `applyCropWorkOrderCompletion` folds an overdue planter's `planterSeedErrorPct`/`unevenEmergencePenaltyPct` into stand population and seed quality (`src/farmbench/engine/crop-completion.ts:931-960`).

## Entity-specific checks

- 150/200-hp implement list verified from `equipment.json`: `planter_16row`, `chisel_plow_12ft`, `field_cultivator_15ft`, `subsoiler`, `potato_planter_4row`, `potato_harvester_2row` at 150 hp; `beet_defoliator_lifter` at 200 hp (refused).
- `transport_machine` is the tractor's published capability and is accepted by `machineCapabilityVerdict` without requiring a mounted implement.
- No 200-hp implement can silently bind: both configure and the shared verdict apply the same power clause.

## Findings

- RT1-SPEED-SCOPE (Low) is scope documentation only - field pace is implement-governed (`physics.ts#planOperation`), catalog speed drives switch travel.

Back to the [pack index](README.md).
