# Stage 8 - Winter, cold and storm exposure

Verdict: **Fully functional** (source-verified).

## Claim under test

Off-season the header is shed-stored. Storms, flood and freeze must reach a stored implement through live callers; uncovered winter lay-down must cost condition; a covered, maintained header must emerge serviceable; the storm must be observable and recoverable (cover, move, repair).

## Trace

| Element | Evidence | Class |
|---|---|---|
| Storm damage | `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage` (1482-1545): every unsheltered fleet machine, headers included, loses `severity * MAX_STORM_STRUCTURE_DAMAGE_PCT`, resale recomputed, `MACHINE_STORM_DAMAGE` notice naming `repair_machine` | source-verified |
| Live caller | `src/farmbench/engine/events.ts` 1190-1204 calls it for storm/structure-damage events | source-verified |
| Shelter | `#machineStormSheltered` (1458-1474): laid-up header with a current year and a shed above `STRUCTURE_FAILED_CONDITION_PCT` is spared; a laid-up machine with no shed id is also spared | source-verified |
| Lay-up tool | `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts` 1567+): `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`, then one 8,500c ledger line; `unlay_machine` reverses the flag | source-verified |
| Cold soak | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2601-2705): a non-laid-up exposed machine loses condition via `machineColdExposureLossPct` (capped 8%/night, decaying by exposure count), stamps `coldStartRiskPct`, emits `MACHINE_COLD_EXPOSURE` | source-verified |
| Flood protection | `#protectAssetsFromFlood` (1680-1745) marks machines `floodSafe` with a through-day; live caller `src/farmbench/tools/registry/infrastructure.ts` 895 after payment | source-verified |
| Observability | `machine:laid_up` alert (observe-alerts.ts 1550-1563), cold-start alert >=25% (1565-1575), storm notice | source-verified |
| Recovery | `repair_machine` restores condition; lay-up/unlay and flood protection are the preventive paths | source-verified |

## Notes

- The unlaid-up header is damaged by a storm; the laid-up one is not - both directions are covered by the same predicate.
- A laid-up machine is exempt from cold soak via `layUpCoverActive` (`machinery-system.ts` 2442, 2656).
- Exposure is charged once per machine per day (`lastColdExposureYearIndex/Day` guard).
- No runtime weather event was probed; the claim is source-level.
