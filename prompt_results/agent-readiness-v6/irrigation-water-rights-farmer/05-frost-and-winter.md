# Stage 5 - Frost and winter

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_water_ops`, `winterise_irrigation`, `plant_field` frost gate registered |
| Reachable | Pass - M/A/E; tender crop + forecast within buffer |
| Executed | Pass (source) - Evening arm resolves at Night |
| Effective | Pass (source) - survival guard capped at 0.85 for 18,000 cents |
| Observable/recoverable | Pass - alerts, `PIPE_BURST_IRRIGATION_CODE`, `repair_burst_pipe` |
| Settled/durable | Pass (source) - armed record persisted and consumed |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Frost arm is priced and eligibility-gated | `src/farmbench/engine/water-operations.ts#armFrostProtection`; `src/farmbench/engine/water-rights.ts#frostProtectionEligibility` | SV |
| Night resolves the arm against actual temperature | `#advanceWaterOpsNight`; `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` | SV |
| Stronger previous guard is not overwritten | `src/farmbench/engine/water-rights.ts#frostGuardActiveOn` | SV |
| Winterisation has a day-280 deadline and a 6,000-cent cost | `#winterisationStatus`, `#WINTERISATION_DEADLINE_DAY` | SV |
| Skipping winterisation can cost 65,000 cents and disable irrigation 21 days | `#burstPipeOutcome`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#BURST_REPAIR_WINDOW_DAYS` | SV |
| Planting frost gate requires an explicit override | `#frostPlantingGate`, `#FROST_TENDER_CROPS` | SV |

## Trace

- Tools: `manage_water_ops` (`frost`/`pivot`/`outlet`/`status`), `winterise_irrigation`, `plant_field` frost override.
- Availability: tender crop, armed in Evening, cash.
- Handler mutation: `FrostArmRecord` with target year/day; winterisation stamp; burst stamp.
- Scheduler/Night: `advanceWaterOpsNight` in the labour/water Night pass.
- Persisted state: arm record, burst stamp, `burstCostPosted`.
- Observation: `waterOpsAlerts`, field decision projection.
- Ledger/NAV: 18,000 arm, 6,000 winterisation, 65,000 burst (posted once).
- Rejection/recovery: already contained refused; insufficient cash; second repair cannot charge twice (`clearBurstFromField`).

## Notes

The frost guard applies only to a still-tender armed crop; the planting gate is separate.
