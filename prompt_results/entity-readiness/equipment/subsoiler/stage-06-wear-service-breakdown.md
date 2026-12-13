# Stage 6: Wear, service and breakdown

Verdict: **Functional**, with the cold-wear value drift (source 4, prompt 2).

Trace: machinery pass `src/farmbench/engine/machinery-system.ts:317-537` →
`applyMachineWear` (`src/farmbench/engine/machinery.ts:301-331`) →
`breakdownHazard`/`machineBreakdownProbability` → `rollBreakdown` → pause →
`runScheduledMaintenance` (`machinery-system.ts:2707`) →
`machineWorkRateFactor` (`src/farmbench/engine/scheduler/index.ts:1103-1106`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Wear `min(5, h × wearFactor × 0.1 × weather)` | `machinery.ts:311-315` | Matches | source-verified |
| Cold wearFactor 2 vs 0.5 | `machinery-system.ts:454-456`; `COLD_WEAR_MULTIPLIER` `machinery.ts:206` | Cold = **4**, mild = 0.5 | source-verified (value differs) |
| Service 100 h or 500 km | `machinery.ts:277, 695, 783-791` | `DUE_SERVICE` blocks binding | source-verified |
| Service 2% + 12,000¢ | `machinery.ts:292-298`; `machinery-system.ts:2746-2800` | Full restore + clock reset | source-verified |
| Hazard formula, 0.6 cap | `machinery.ts:342-352, 362-380` | Matches | source-verified |
| Rate factor reduces real acres ripped | `machinery.ts:427-434`; `scheduler/index.ts:1103-1106` | At condition 60 ≈0.867 | source-verified |
| Deep till carries the implement structural-break roll | `tillageImplementBreakageHazard` `machinery-system.ts:1746-1777` (cap 0.12), `till_soil`/`deep_till` branch `469-502`; notice `658-670` | Deep pass 1.5× hazard | source-verified |

## Findings

- **COLD-WEAR-VALUE** (Low): `COLD_WEAR_MULTIPLIER` is 4, not 2. Fix: align
  documentation or retune. Regression: 1 h frozen till → h × 4 × 0.1 × weather.
