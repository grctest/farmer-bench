# Stage 6: Wear, service and breakdown

Verdict: **Functional**, with one documented-value drift (cold wear multiplier
is 4 in source, not the prompt's 2).

Trace: machinery Night/day wear pass `createMachinerySystem`
(`src/farmbench/engine/machinery-system.ts:317-537`) → `applyMachineWear`
(`src/farmbench/engine/machinery.ts:301-331`) → `breakdownHazard` /
`machineBreakdownProbability` → `rollBreakdown` → order pause + `outOfService`
→ `machineHoursUntilService`/`machineServiceOverdue` → `runScheduledMaintenance`
(`machinery-system.ts:2707`) → `machineWorkRateFactor` slow-down
(`src/farmbench/engine/scheduler/index.ts:1103-1106`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Wear `min(5, h × wearFactor × 0.1 × weather)` | `machinery.ts:311-315` | Matches | source-verified |
| Cold wearFactor 2 vs 0.5 mild | `machinery-system.ts:454-456`; `COLD_WEAR_MULTIPLIER` `machinery.ts:206` | Cold = **4**, mild = 0.5 | source-verified (value differs from prompt) |
| Service at 100 engine-hours or 500 km | `MACHINE_SERVICE_INTERVAL_HOURS` `machinery.ts:277`; `MACHINE_SERVICE_DISTANCE_KM` `machinery.ts:695`; `machineServiceOverdue` `machinery.ts:783-791` | Matches; blocking `DUE_SERVICE` in the capability verdict | source-verified |
| Service costs 2% of value + 12,000¢ | `machineMaintenanceCostCents` `machinery.ts:292-298`; Night debit `machinery-system.ts:2746-2800` | Matches; restores full condition and resets hour/km clocks | source-verified |
| `breakdownHazard = min(.25, .01 + .15 × ((100-c)/100) × min(1,h/10))` | `machinery.ts:342-352` | Matches | source-verified |
| Combined probability capped 0.6 | `machineBreakdownProbability` `machinery.ts:362-380` | Matches (neglect + cold uplifts layered) | source-verified |
| Rate factor 1 / 0.8–0.9 / grounded | `machineWorkRateFactor` `machinery.ts:427-434` | 1 at ≥70, 0.8→0.9 over 40–69, 0 below 40 | source-verified |
| Degraded rate is economically real | `scheduler/index.ts:1103-1106` multiplies productive hours | At 9 ac/h a 0.8 factor = 7.2 ac/h | source-verified |

## Findings

- **COLD-WEAR-VALUE** (Low): `COLD_WEAR_MULTIPLIER` is `4`, so freezing work
  wears at 4 vs 0.5 mild (8×), not the prompt's "2". The exported constant is
  the authority. Fix: correct the documentation or the constant deliberately;
  regression: work a frozen field for 1 h and assert wear = h × 4 × 0.1 ×
  weather multiplier.
