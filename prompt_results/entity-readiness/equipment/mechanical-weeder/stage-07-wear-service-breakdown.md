# Stage 7: Wear, service and breakdown

Verdict: **Functional**, with finding **COLD-WEAR-VALUE** (brief says cold wear factor 2; source uses 4).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Wear | `src/farmbench/engine/machinery.ts#applyMachineWear` (`:301-331`): `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overload))`, persisting condition and hours. |
| Weather | `#weatherWearMultiplier` (`:218-241`). |
| Cold factor | `COLD_WEAR_MULTIPLIER` 4 (`:206`); `(freezing ? 4 : 0.5)` (`machinery-system.ts:453-456`). |
| Service clocks | `MACHINE_SERVICE_INTERVAL_HOURS` 100, `MACHINE_SERVICE_DISTANCE_KM` 500, `#machineHoursUntilService` (`:277-289`, `:783-791`). |
| Night service | `#runScheduledMaintenance` (`machinery-system.ts:2707-2838`): 2% of value + 12,000¢, restore and reset clocks, defer on short cash. |
| Breakdown | `#breakdownHazard` (`:342-352`), `#machineBreakdownProbability` 0.6 cap (`:362-380`), `#rollBreakdown` (`:481-498`). |
| Alert | `SERVICE_DUE`, `MACHINE_GROUNDED`, status readouts. |
| Persisted state | `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `workshopJobId`. |
| Ledger / NAV | Service debits `repairs`/`cash`; condition writes recompute resale. |
| Evidence class | source-verified. |

## Assessment

The weeder wears and services on the shared model; a breakdown pauses the weed
order and is disclosed. The brief's cold wear factor of 2 is not the source
value: the exported constant is 4, so cold work wears 8× the in-season factor.

## Gaps

- **COLD-WEAR-VALUE** (Low).
