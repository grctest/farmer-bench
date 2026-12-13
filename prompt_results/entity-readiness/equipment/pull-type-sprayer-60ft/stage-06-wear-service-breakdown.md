# Stage 6: Wear, service and breakdown

Verdict: **Functional**, with the documented-value drift on the cold wear
multiplier (source 4, prompt 2).

Trace: machinery pass `src/farmbench/engine/machinery-system.ts:317-537` →
`applyMachineWear` (`src/farmbench/engine/machinery.ts:301-331`) →
`breakdownHazard`/`machineBreakdownProbability` → `rollBreakdown` → pause +
`outOfService` → `machineServiceOverdue` → `runScheduledMaintenance`
(`machinery-system.ts:2707`) → `machineWorkRateFactor`
(`src/farmbench/engine/scheduler/index.ts:1103-1106`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Wear `min(5, h × wearFactor × 0.1 × weather)` | `machinery.ts:311-315` | Matches | source-verified |
| Cold wearFactor 2 vs 0.5 mild | `machinery-system.ts:454-456`; `COLD_WEAR_MULTIPLIER` `machinery.ts:206` | Cold = **4**, mild = 0.5 | source-verified (value differs) |
| Service at 100 h or 500 km | `machinery.ts:277, 695, 783-791` | Blocks binding with `DUE_SERVICE` | source-verified |
| Service 2% value + 12,000¢ | `machineMaintenanceCostCents` `machinery.ts:292-298`; Night debit `machinery-system.ts:2746-2800` | Matches; full condition restore and clock reset | source-verified |
| Hazard formula and 0.6 cap | `breakdownHazard` `machinery.ts:342-352`; `machineBreakdownProbability` `362-380` | Matches | source-verified |
| Rate factor bands reduce real acres sprayed | `machinery.ts:427-434`; applied `scheduler/index.ts:1103-1106` | 1 / 0.8–0.9 / 0 at <40 | source-verified |
| Slower rate reduces real pest control | order progress feeds completed acres; `applySprayWorkOrderCore` scales chemical by acres and efficacy by setup | Fewer acres treated per hour, so less control for the same window | source-verified (inference from wired acres) |

## Findings

- **COLD-WEAR-VALUE** (Low): `COLD_WEAR_MULTIPLIER` is `4`; freezing work is 8×
  mild wear, not 2×. Fix: align documentation or retune the constant. Regression:
  1 h frozen spray → wear = h × 4 × 0.1 × weather multiplier.
