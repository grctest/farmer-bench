# Stage 7: Wear, service and breakdown

Verdict: **Functional**, with the cold-wear value drift (source 4, brief 2).

Trace: machinery pass `src/farmbench/engine/machinery-system.ts:317-537` →
`applyMachineWear` (`src/farmbench/engine/machinery.ts:301-331`) →
`breakdownHazard`/`machineBreakdownProbability` → `rollBreakdown` → pause/notice →
`machineHoursUntilService` → `runScheduledMaintenance`
(`machinery-system.ts:2707`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| `min(5, h × wearFactor × 0.1 × weather)` | `machinery.ts:311-315` | Matches | source-verified |
| Persists condition and hours | `MachineState` condition/engineHours written by the wear pass | Yes | source-verified |
| Service due 100 h or 500 km | `machinery.ts:277, 695, 783-791` | `DUE_SERVICE` blocks binding | source-verified |
| Maintenance 2% value + 12,000¢ | `machineMaintenanceCostCents` `machinery.ts:292-298`; Night debit `machinery-system.ts:2746-2800` | Matches | source-verified |
| Hazard formula and 0.6 cap | `machinery.ts:342-352, 362-380` | Matches | source-verified |
| Live tick with disclosed alert, not post-hoc | pause + notice in the machinery pass; `MACHINE_GROUNDED` notice `machinery-system.ts:646-657` | Yes | source-verified |

## Findings

- **COLD-WEAR-VALUE** (Low): `COLD_WEAR_MULTIPLIER` is 4, not 2. Fix: align
  documentation or retune. Regression: 1 h frozen roll → h × 4 × 0.1 × weather.
