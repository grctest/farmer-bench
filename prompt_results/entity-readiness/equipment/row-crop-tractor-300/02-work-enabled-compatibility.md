# 2. Work enabled and compatibility (power, mount, crop scope, headers/options)

## Scope

The tractor carries `transport_machine` and powers T3 implements; verify the power ceiling, attach/header switch cost, that incompatible pairings cannot silently bind, and that the implement drives a persisted outcome.

## Evidence matrix

| Gate | Tool / action (schema) | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Operation capability | `configure_machine`, `activate_work_order`, `start_work_order` | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | bound machine must itself carry the capability or its attached implement must; `NO_CAPABLE_EQUIPMENT` / `IMPLEMENT_INCOMPATIBLE` otherwise | `machine.attachmentId` / `configure.attachmentId`, work order binding | alert/rejection payload names `configure_machine` or `buy_machine` | — | `source-verified` |
| Power gate | `configure_machine` | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | `powerHp < requiredPowerHp` -> `IMPLEMENT_INCOMPATIBLE`; runs at configure and activation; `machineCapabilityVerdict` re-checks `attachment.required_power_hp` at dispatch | — | rejection reason includes both hp values | — | `source-verified` |
| Mount / header rules | `configure_machine` | `checkMachineConfigure`, `headerCoversCrop` | `headerMount: combine` only on combine; `kind !== 'header'` refused; header crop scope checked up front | — | `IMPLEMENT_INCOMPATIBLE` | — | `source-verified` |
| Attach switch | `configure_machine` | `ATTACH_SWITCH_HOURS` 0.5, `HEADER_SWITCH_HOURS` 1, `travelSpeedKphFor` | `switchHours` = 0.5 (attach) + 1 (header); `switchKm = switchHours x travelSpeedKphFor(...)`; 300-hp tractor catalog `working_speed_kph` 30 -> 15 km for a 0.5 h attach; `SWITCH_TRAVEL_KMH` 8 is only the fallback | `switchHoursPending` stamped; scheduler debits once (`engine/scheduler/index.ts`) | result payload publishes `switchHours`/`switchKm` | not a cash line | `source-verified` + `runtime-probed` (F-06 documented) |
| Implement outcome | `start_work_order` -> dispatch | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | planter calibration feeds `planterSeedErrorPct` and `unevenEmergencePenaltyPct` into stand population and seed quality; harvest/haul use the bound implement | crop stand, work-order progress | status/observation reflects progress | harvest settlement | `source-verified` |
| T1/T2 implement acceptance | `configure_machine` | `checkMachineConfigure` | a lower-power implement is accepted (no tier ceiling exists; only `required_power_hp` is enforced); a 200-hp implement passes on 300 hp, 400 hp is refused | — | — | — | `source-verified` + `runtime-probed` (F-07 documented) |
| No silent bad bind | dispatch | `machineCapabilityVerdict` | the bound machine's own catalog row (or its explicit attachment) must carry the operation; a fleet-wide catalog row cannot legalise an incapable unit | — | rejection names machine and operation | — | `source-verified` |

## Notes

- There is no engine "T3 ceiling" beyond `power_hp >= required_power_hp`: the catalog T3 tractor's 300 hp is the ceiling in practice because no implement requires more than 200 hp. A "T1/T2 implement accepted without warning" is not flagged; it is simply accepted (normal behaviour). This is prompt wording drift, documented in F-07 and verified by the 300 impl test.
- `switchTravelKmh` resolves through the catalog `working_speed_kph` (30 for this tractor), so switch distance for a 0.5 h attach is 15 km, not the 8 kph fallback. See F-06 (verified by test).

## Stage verdict

**Fully functional (source-verified, runtime-probed)** — the power/mount/capability gates are live at configure, activation and dispatch, and the paired implement changes persisted crop outcomes.
