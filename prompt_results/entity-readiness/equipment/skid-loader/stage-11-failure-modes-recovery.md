# Stage 11 - Failure modes and recovery

**Verdict: Fully functional** (source-verified code paths).

## Enumerated failure modes

| Mode | Code | Recovery | Evidence |
|---|---|---|---|
| Breakdown | `outOfService`, order paused | `repair_machine`, `schedule_maintenance` | `src/farmbench/engine/machinery-system.ts` breakdown branch |
| Empty tank | pause, `FUEL_RESERVE_LOW` | `refuel` | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `#lowFuelReserveObservation` |
| Grounded site | `machineGrounded` blocks binding | repair/service | `#machineGrounded`, `#GROUNDED_CONDITION` |
| Mismatched attachment | `WRONG_ATTACHMENT`, `IMPLEMENT_INCOMPATIBLE` | `configure_machine` | `#checkMachineConfigure`; `application-constraints.ts#constructAttachmentGate` |
| Overload | `LOADER_OVERLOAD` | lighter load or bigger attachment | `constructAttachmentGate` |
| Cold start | `coldStartRiskPct` | winter-grade `refuel` / `lay_up_machine` | `#coldStartFailureRisk` |
| Missing parts | `partsStatus: ordered` | `repair_machine` | machinery-system breakdown branch |
| Structure still failing after partial job | `constructReady: false`, `PRECONDITION_FAILED` | new `start_work_order` + `activate_work_order` | `src/farmbench/tools/registry/machinery-repair.ts` (`repair_structure`) |
| Storm damage over 40% per event | damage clamp | repeated storms accumulate to lost condition, repair restores | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT`, `#accumulatedStormDamagePct` |
| Lien-blocked sale | lien code | `release_lien` | `lender.ts#lienSaleGuard` |

## Notes

- A rejected `repair_structure` does not change condition or cash; a rejected configure leaves the stored pairing untouched.
- No failure path was exercised at runtime.
