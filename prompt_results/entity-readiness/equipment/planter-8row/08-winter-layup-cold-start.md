# Stage 8 — Winter lay-up and cold start (`planter_8row`)

**Stage verdict: Fully functional.** (Prior PL8-COLD-CAP resolved in current source.)

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `lay_up_machine` (order 72.8, phase `M/A/E`) is provider-visible with explicit codes; `unlay_machine`; `get_machinery_status` publishes laid-up year, cold regime and exposure state. | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `unlay_machine` entry; `src/farmbench/tools/registry/machinery.ts#get_machinery_status:774–759` | source-verified |
| Reachable | `lay_up_machine` requires a covered, intact shed with free space (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`), cash ≥ 8,500¢, machine not busy, not already laid up; `dry_run` returns `PREVIEW_ONLY`. | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry:1541–1641` | source-verified |
| Executed | Tool posts one 8,500¢ `repairs`/`cash` line and stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`. Night `applyMachineLayUp` (automatic in freezing season) posts the same single charge when a covered shed exists and does not re-charge a tool-laid machine; protection persists across the year boundary. | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp:2442–2565`, `#MACHINE_LAY_UP_COST_CENTS = 8_500`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry:1642–1703` | source-verified |
| Effective | `coldStartFailureRisk(winterDiesel, freezing)` = 0.25 for summer diesel in a freeze, 0 with winter diesel; `machineColdExposureLossPct` caps per-night loss at 8%; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` caps charged exposure nights per machine-year; laid-up machines take no exposure. | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure:2635–2659` | source-verified |
| Observable | `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP`, cold-start notices; `get_machinery_status` exposes `coldStartRiskPct`, `laidUp`, `layUpYearIndex`; cold-exposure comparator is `settlementInput: false` advisory. | `src/farmbench/engine/machinery-system.ts:2665–2675`; `src/farmbench/engine/machinery.ts#MachineColdExposureComparator` | source-verified |
| Settled | Cold loss written through `withRecomputedResale` (condition + resale together); lay-up ledger line posted once; no double-post across tool and Night paths. | `src/farmbench/engine/machinery.ts#withRecomputedResale`; `layUpToolEntry`, `applyMachineLayUp` | source-verified |
| Durable | `layUpThroughYearIndex` carries protection into next season; exposure count resets on year change; invariants guard state. | `src/farmbench/engine/machinery-system.ts:2639–2643`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Recovery | Failed cold start: `COLD_START_REFUSED` in `machineCapabilityVerdict` names `refuel` (winter diesel); `FROZEN_GROUND` calibration refusal names `retry after thaw`; lay-up refusal names shed/cash fixes. | `src/farmbench/engine/scheduler/machine-capability.ts:266–288`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:192–203` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Lay-up charges 8,500¢ and persists off-season across year boundary | `MACHINE_LAY_UP_COST_CENTS`, `layUpToolEntry`, `applyMachineLayUp` | source-verified | Pass (COMMON-08 resolved) |
| Cold-start 0.25 failure for summer diesel in freeze | `coldStartFailureRisk`, `COLD_START_UPSET_PCT` | source-verified | Pass |
| Exposure loss capped 8%/night and 6 nights/year | `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `applyMachineColdExposure:2643` | source-verified | Pass (PL8-COLD-CAP resolved) |
| Failed cold start has actionable recovery | `machineCapabilityVerdict` `COLD_START_REFUSED` + `refuel` | source-verified | Pass |
| Calibration not instant while laid up/frozen | `calibrateToolEntry:164–203` | source-verified | Pass |

## Stage findings

- None open. The previous audit's PL8-COLD-CAP is verified resolved: the annual night cap is enforced in `applyMachineColdExposure`, with the decay factor `1/(1+0.25n)` and floor 0.1 on top.

Runtime behavior not re-probed.
