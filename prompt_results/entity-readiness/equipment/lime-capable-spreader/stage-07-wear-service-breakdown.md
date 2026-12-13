# Stage 7: Wear, service and breakdown

Verdict: **Functional**, with finding **COLD-WEAR-VALUE** (brief says cold wear factor 2; source uses 4).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Wear | `src/farmbench/engine/machinery.ts#applyMachineWear` (`machinery.ts:301-331`): `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overload))`, persisted condition and engine hours. |
| Weather | `#weatherWearMultiplier` (`machinery.ts:218-241`). |
| Cold factor | `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:206`); `machinery-system.ts:453-456`. |
| Service | `#MACHINE_SERVICE_INTERVAL_HOURS` 100, `#MACHINE_SERVICE_DISTANCE_KM` 500, `#machineHoursUntilService` (`machinery.ts:277-289`, `:783-791`). |
| Night service debit | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (`:2707-2838`): 2% of machine value + 12,000¢, restores condition and resets clocks; defers when cash is short. |
| Breakdown | `#breakdownHazard` (`machinery.ts:342-352`), `#machineBreakdownProbability` 0.6 combined cap (`:362-380`), `#rollBreakdown` (`:481-498`). |
| Alert | `SERVICE_DUE`, `MACHINE_GROUNDED`, `get_machinery_status` service readouts. |
| Persisted state | `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `workshopJobId`, `coldStartRiskPct`. |
| Ledger / NAV | Service debits `repairs`/`cash`; condition writes recompute resale. |
| Corrosive lime | No lime-specific corrosion term exists in the wear path; the generic weather/condition model applies. |
| Evidence class | source-verified. |

## Assessment

The spreader wears, services and breaks down on the shared machinery model. Its
`fertilize` passes accrue engine hours on the implement record, the 100 h / 500
km clocks are truthful, and service is a real Night debit rather than a notice.
Breakdown probability is evaluated on live worked hours with a disclosed pause.

The brief's cold-season factor of 2 is not the source value: the exported
constant is 4, so cold work wears 8× the in-season factor. Recorded as
**COLD-WEAR-VALUE**; the brief or the constant is stale, and the source is what
the engine applies.

No corrosive-lime wear term is modelled; that is a documented absence, not a
broken gate.

## Gaps

- **COLD-WEAR-VALUE** (Low).
