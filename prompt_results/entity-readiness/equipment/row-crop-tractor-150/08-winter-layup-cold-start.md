# 8. Winter lay-up and cold start

## Scope

`lay_up_machine` cost, `applyMachineLayUp` at Night, cold-start failure risk, and the overnight cold-exposure penalty and annual cap.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Lay-up tool | `lay_up_machine` | order 72.8, `M/A/E` | `layUpToolEntry` | checks shed capacity/condition, busy, cash; posts 8,500¢; sets `laidUp:true`, `layUpYearIndex`, `layUpStructureId`, `layUpThroughYearIndex` | — | persisted lay-up stamps; `layUpStructureId` invariant | `MACHINE_LAID_UP` notice; `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes | `repairs` debit / cash credit once | `tools/registry/machinery-logistics.ts#lay_up_machine` | source-verified |
| Night lay-up | automatic | Night pass | `applyMachineLayUp` | freezing-season pass lays up idle units once per year, posts `MACHINE_LAY_UP_COST_CENTS` (8,500); outside freeze only `layUpRequested` | machinery system Night | `laidUp`, `layUpYearIndex` | `MACHINE_LAY_UP_NOTICE`; `NO_COVERED_SHED` | `repairs` debit / cash credit | `engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Cold-start risk | work/Night | `applyFuelColdNotice` + work progress | `coldStartFailureRisk` | summer diesel (`winterDiesel !== true`) in freeze → `COLD_START_UPSET_PCT` 0.25; winter → 0 | breakdown probability uplift | `coldStartRiskPct` persisted | `get_machinery_status` exposes `coldStartRiskPct` | — | `engine/machinery.ts#coldStartFailureRisk` | source-verified |
| Cold exposure | Night | Night pass | `applyMachineColdExposure` | `machineColdExposureLossPct` up to 8%/night, decaying as exposures accumulate; laid-up shed cover spares; stops at 6 charges/year (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`) | Night | `condition` decrement + `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`; resale recomputed | `MACHINE_COLD_EXPOSURE` notice | NAV via `withRecomputedResale`; no cash | `engine/machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | source-verified |
| Stale-clearing | Night | Night pass | `applyMachineColdExposure` | when freeze ends, clears persisted `coldStartRiskPct` | — | persisted risk cleared | — | — | `engine/machinery-system.ts` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Lay-up costs 8,500¢ once | source-verified | `MACHINE_LAY_UP_COST_CENTS`, lay-up tool/Night pass |
| `applyMachineLayUp` runs at Night | source-verified | Night pass in `machinery-system.ts` |
| Summer diesel in freeze risk = 0.25 | source-verified | `COLD_START_UPSET_PCT`, `coldStartFailureRisk` |
| Cold exposure up to 8%/night and annual cap | source-verified | `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `applyMachineColdExposure` |
| Exposure consumes persisted condition/resale | source-verified | `withRecomputedResale` in `applyMachineColdExposure` |

## Stage verdict

**Fully functional** (source-verified). Note: RT1-03 (annual exposure cap) is present as a 6-night cap in current source; the prompt's implementation notes still list it as open, but the cap is wired.
