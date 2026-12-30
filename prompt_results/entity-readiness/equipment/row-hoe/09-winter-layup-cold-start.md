# 9. Winter lay-up and cold start

## Scope anchor

`applyMachineLayUp` charges 8500¢ and changes stored state so the hoe cannot be
hitched without an activation path. `machineColdExposureLossPct` caps exposure at
8 % per night, decays with each additional exposure night, and
`coldStartFailureRisk` applies the 0.25 summer-diesel-in-freeze penalty. Un-lay-up
and cold-start retry are real, non-destructive transitions.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Lay-up charge | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` = 8,500 (2513); `applyMachineLayUp` (2599); `machinery-logistics.ts#lay_up_machine` (1529) | Tool posts one `repairs` debit / `cash` credit of 8,500¢ and stamps `laidUp: true`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year + 1`; explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `ALREADY_LAID_UP` / `INSUFFICIENT_FUNDS` codes (COMMON-08 resolved). | source-verified |
| Protection | `layUpProtectionActive` (2572) + `layUpCoverActive` (2556) | Protection holds this year and next; a shed that is sold or falls to ≤ failure condition ends cover. | source-verified |
| Lay-up hitching gate | `scheduler/machine-capability.ts` lines 198 / 674; `resolveMachineBinding` | A laid-up machine or attachment returns `MACHINE_LAID_UP` with `enablingTool: unlay_machine`. | source-verified |
| Un-lay-up | `tools/registry/machinery-logistics.ts#unlay_machine` (1763) | Non-destructive clear of `laidUp`/`layUpYearIndex`; the machine can then be bound again. | source-verified |
| Cold exposure base | `machinery.ts#machineColdExposureLossPct` (1690) | `severity = clamp((2 − tempC)/10, 0, 1)`; loss `min(8, severity × (4 + risk × 16))`, rounded to 0.01 %. | source-verified |
| Exposure decay | `machinery-system.ts#applyMachineColdExposure` (line 2793-2800) | `loss = base × max(0.1, 1/(1 + exposureCount × 0.25))`, annual night cap `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; stamps `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount`; posts `MACHINE_COLD_EXPOSURE` notice. | source-verified |
| Cold-start risk | `machinery.ts#coldStartFailureRisk` (1664), `COLD_START_UPSET_PCT` = 0.25 | Freezing + summer diesel → 0.25; winter diesel → 0; not freezing → 0. A tankless hoe uses `sprayerWaterFreezeRisk` (0.25) for water-freeze soak. | source-verified |
| Cold-start refusal | `scheduler/machine-capability.ts` lines 293-311 | A tank-bearing power unit with summer diesel on a freezing basis returns `COLD_START_REFUSED` (`enablingTool: refuel`); a warm refuel with winter grade clears it. | source-verified |
| Night lay-up | `createMachinerySystem` (line 723-728) | `applyMachineLayUp` runs at Night in freezing season (automatic) or on request; `applyMachineColdExposure` runs on Night. | source-verified |
| Status observability | `get_machinery_status` | Publishes `laidUp`, `layUpYearIndex`, `coldExposureApplicable`, `coldStartRiskPct`, `winterDiesel`, `setupHint` ("lay up before the freeze to avoid cold-soak; refuel the tractor for winter work"). | source-verified |

## End-to-end trace

`lay_up_machine` → `coveredShedForLayUp` → 8,500¢ ledger post → stamps
`laidUp`; binding later returns `MACHINE_LAID_UP` → `unlay_machine` clears it;
Night `applyMachineColdExposure` computes the capped, decaying loss for any
unstored machine and stamps `coldStartRiskPct`; a tank-bearing tractor with
summer diesel and a freezing forecast is refused at binding until `refuel` with
winter grade.

## Verdict

**Fully functional (source-verified)** for lay-up, protection, cold exposure and
cold-start recovery.

