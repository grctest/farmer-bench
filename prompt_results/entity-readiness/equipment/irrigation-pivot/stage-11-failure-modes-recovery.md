# Stage 11 - Failure modes and recovery

**Verdict: Fully functional** (source-verified code paths).

## Enumerated failure modes

| Mode | Code | Recovery | Evidence |
|---|---|---|---|
| Used acquisition | `USED_UNAVAILABLE` | new purchase only | `src/farmbench/tools/registry/machinery.ts` (`buy_machine`) |
| Lease acquisition | `LEASE_UNAVAILABLE` | new purchase only | `machinery.ts` (`lease_machine`) |
| Wrong field | `WRONG_FIELD` | `configure_machine` (reinstall) | `src/farmbench/engine/scheduler/machine-capability.ts` |
| Breakdown | `outOfService`, order paused | `repair_machine`, `schedule_maintenance` | `src/farmbench/engine/machinery-system.ts` |
| Empty tank | pause, `FUEL_RESERVE_LOW` | `refuel` | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` |
| Saturated field / over-application | feasibility/setback rejection or clamped saturation | smaller `mm`, reschedule | `field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `crop-zone-commit.ts` |
| Frozen pipes past deadline | `BURST_PIPE` notice, repair order, 65,000 c | containment/repair via `water-operations.ts#clearBurstWithContainment`; `winterise_irrigation` next year | `water-rights.ts#burstPipeOutcome`; `agronomy-field-weather.ts` |
| Failed well/pump | `IRRIGATION_ASSET_FAILED` | `repair_infrastructure_asset` | `assertIrrigationOrderGates` |
| Missing parts | `partsStatus: ordered` | `repair_machine` | machinery-system breakdown branch |
| Cold start | `coldStartRiskPct` | winter-grade `refuel` / `lay_up_machine` | `#coldStartFailureRisk` |
| Lien-blocked sale | lien code | `release_lien` | `lender.ts#lienSaleGuard` |

## Notes

- A rejected irrigation order returns unchanged state before water is consumed; a rejected used/lease purchase posts no cash.
- The burst path is a persisted consequence (repair work order + spill markers), not a notice only.
- No failure path was exercised at runtime.
