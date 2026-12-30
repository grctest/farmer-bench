# 2. Work enabled and compatibility (power, mount, crop scope, headers)

## Scope

`transport_machine` capability, T2 power ceiling for 150/200-hp implements, attach/header switch cost, and whether the configured implement drives a persisted outcome.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Power ceiling | `configure_machine` | order 44.2, `M/A/E` | `checkMachineConfigure` | `powerHp < requiredPowerHp` → `IMPLEMENT_INCOMPATIBLE`; `powerHp` comes from bound catalog row, never caller | scheduler `machineGrounded`/capability rejects under-powered pairing | refuses before any mutation | reason cites needed vs offered hp | — | `engine/machinery.ts#checkMachineConfigure` | source-verified |
| 200-hp refusal | `configure_machine` | `M/A/E` | `checkMachineConfigure` | `beet_defoliator_lifter` (200 hp) on a 150-hp unit → `IMPLEMENT_INCOMPATIBLE` | unbound implement | — | — | — | `checkMachineConfigure` | source-verified |
| Capability match | `configure_machine` | `M/A/E` | `checkMachineConfigure` | `implementCapabilities.includes(operation)` else `IMPLEMENT_INCOMPATIBLE` | — | — | — | — | `checkMachineConfigure` | source-verified |
| Header mount | `configure_machine` | `M/A/E` | `checkMachineConfigure` | header `mount: combine` on a non-combine power unit → `IMPLEMENT_INCOMPATIBLE`; `headerCoversCrop` enforces crop_scope | — | — | — | — | `checkMachineConfigure`, `headerCoversCrop` | source-verified |
| Switch time | `configure_machine` | `M/A/E` | `checkMachineConfigure` | attach 0.5 h (`ATTACH_SWITCH_HOURS`), header 1 h (`HEADER_SWITCH_HOURS`) | charges time to bound active order | `switchHours` | — | — | `checkMachineConfigure` | source-verified |
| Switch travel | `configure_machine` | `M/A/E` | `travelSpeedKphFor` | switchKm = switchHours × catalog `working_speed_kph` (30 for this tractor); 8 kph is only the fallback | — | — | `switchKm` | — | `travelSpeedKphFor` | source-verified (F-03) |
| Persisted binding | `configure_machine` | `M/A/E` | configure handler | stamps `machine.attachmentId` / `machine.headerId` / `machine.configure` | work-order activation reads stored `attachmentId` | `configure` persisted; sold machine detached (`detachSoldMachine`) | — | option price ledger if any | `tools/registry/machinery-configure.ts` | source-verified |
| Outcome | `activate_work_order` | scheduler | binds machine + header/attachment | crop completion reads attached implement calibration and capability; till/plant/haul execution consumes machine | `selector` reads persisted binding | persisted stand/quality | — | — | `engine/crop-completion.ts`, `tools/registry-work-order-activation.ts` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| T2 power ceiling enforced; 200-hp refused | source-verified | `checkMachineConfigure` |
| Attach 0.5 h / header 1 h switch cost | source-verified | `ATTACH_SWITCH_HOURS`, `HEADER_SWITCH_HOURS` |
| Switch distance uses 30 kph, not 8 kph | source-verified | `travelSpeedKphFor`, `checkMachineConfigure` (F-03) |
| Configuration persisted, not caller label | source-verified | `configure_machine` handler |
| Implement drives persisted crop outcome | source-verified | `crop-completion.ts` reads `calibrationSource` / attached machine |

## Stage verdict

**Partially functional** — power/mount/capability gating and persisted binding are real; the switch-travel speed and the prompt's 8 kph expectation do not match (F-03).
