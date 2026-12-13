# Stage 7: Wear, service and breakdown

Verdict: **Functional**, with finding **COLD-WEAR-VALUE**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Wear | `src/farmbench/engine/machinery.ts#applyMachineWear` (`:301-331`): `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overload))`. |
| Weather | `#weatherWearMultiplier` (`:218-241`). |
| Cold factor | `COLD_WEAR_MULTIPLIER` 4 (`:206`); `machinery-system.ts:453-456`. |
| Service clocks | 100 h / 500 km, `#machineHoursUntilService` (`:277-289`, `:783-791`). |
| Night service | `#runScheduledMaintenance` (`machinery-system.ts:2707-2838`): 2% value + 12,000¢, restore/reset or defer. |
| Breakdown | `#breakdownHazard` (`:342-352`), `#machineBreakdownProbability` 0.6 cap (`:362-380`), `#rollBreakdown` (`:481-498`). |
| Stone-ingestion damage | Harvest stone strike posts repair cash and 1-6 condition loss through `withRecomputedResale` (`crop-completion-harvest.ts:269-315`), which raises later `breakdownHazard`. |
| Alert | `SERVICE_DUE`, `MACHINE_GROUNDED`, harvest stone-damage notice. |
| Persisted state | `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`. |
| Ledger / NAV | Service debits `repairs`/`cash`; condition writes recompute resale. |
| Evidence class | source-verified. |

## Assessment

The harvester follows the shared machinery model; a breakdown pauses the lift with an alert. A stone strike is a real condition loss, not just a cash bill, so it feeds the hazard curve. The brief's cold wear factor of 2 is not the source value (4).

## Gaps

- **COLD-WEAR-VALUE** (Low).
