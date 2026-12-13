# Stage 9: Winter lay-up and cold start

Verdict: **Partial**, with finding **COLD-EXPOSURE-CAP** (the six-night annual cap is absent).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `machinery-logistics.ts:1566-1740`) and `unlay_machine` (`machinery-logistics.ts:1805-1900`). |
| Schema | `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run` (`lay_up_machine`); `machineId`/`machine_id`, `dry_run` (`unlay_machine`). |
| Handler codes | `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`. |
| Cost | `MACHINE_LAY_UP_COST_CENTS` 8,500 (`machinery-system.ts:2390`), one `repairs`/`cash` ledger line. |
| Storage state | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpStructureId`, `sprayerLayUp`. |
| Binding gate | `machineCapabilityVerdict` refuses a laid-up machine with `MACHINE_LAID_UP` and `enablingTool: unlay_machine` (`machine-capability.ts:171-186`). |
| Night automatic lay-up | `applyMachineLayUp` (`machinery-system.ts:2476-2603`) lays up eligible machines in the freeze season, assigning shed space. |
| Cold exposure | `applyMachineColdExposure` (`machinery-system.ts:2606-2704`): once per machine-day, skips covered/laid-up machines, computes `machineColdExposureLossPct` and damps by `coldExposureCount`. |
| Per-night cap | `#machineColdExposureLossPct` (`machinery.ts:1688-1705`): `min(8, severity × (4 + coldStartRisk × 16))`. |
| Annual cap | **None**: `coldExposureCount` only damps the loss (`max(0.1, 1/(1 + count × 0.25))`, `machinery-system.ts:2669-2686`); there is no sixth-night limit. |
| Cold start | `#coldStartFailureRisk` (`machinery.ts:1657-1663`): 0.25 for summer diesel below freezing, 0 for winter diesel. The picker has no tank, so it takes `sprayerWaterFreezeRisk` (0.25) through `winterExposureEligible`. |
| Persisted state | `coldStartRiskPct`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`, `winterDiesel`. |
| Observation / alert | `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE` notices; `get_machinery_status` cold fields; `machineColdExposureComparator` publishes the exposed-vs-laid-up comparison as advisory only. |
| Ledger / NAV | 8,500¢ storage prep; cold loss writes condition and resale through `withRecomputedResale`. |
| Evidence class | source-verified. |

## Assessment

Lay-up is a real, reversible transition: `lay_up_machine` posts one 8,500¢ line and stamps protection for the year, a laid-up picker cannot be hitched until `unlay_machine`, and un-lay-up is refused without a charge when the machine is not laid up. Cold exposure caps one night at 8% and clears the risk stamp when the freeze ends.

The gap is the annual bound. The brief promises six charged nights per year; the source keeps counting nights and only decays the loss asymptotically (the tenth night still charges ~29% of the base). A machine parked uncovered through a long freeze keeps losing condition beyond any six-night budget.

## Gaps

- **COLD-EXPOSURE-CAP**: enforce and persist a six-night annual cap (see
  [findings-and-fixes.md](findings-and-fixes.md#cold-exposure-cap-six-night-annual-cap-absent)).
- Low: `applyMachineLayUp` starts with `const automatic = true`
  (`machinery-system.ts:2477`), so the explicit-request branch below it is dead
  code. It does not change behaviour (the tool path is separate), but the
  branch should be removed or the constant made a real option.
