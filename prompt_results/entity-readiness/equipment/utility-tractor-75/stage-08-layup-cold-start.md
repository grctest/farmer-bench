# Stage 8 - Winter lay-up and cold start

Verdict: **Partially functional** (UT-03: the brief's exposure cap is absent).

## Claim under test

`lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` 8,500c and `applyMachineLayUp` is invoked by the
machinery system at Night; a cold start with summer diesel in a freeze carries
`coldStartFailureRisk` 0.25; `machineColdExposureLossPct` may take up to 8% per night for at most
6 exposures a year; both consume persisted state, not just a notice.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Lay-up posts 8,500c | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (2390); posting 2530-2545; tool `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | source-verified |
| Night invocation | `machinery-system.ts` 682-686 (`applyMachineLayUp`, `applyMachineColdExposure`) | source-verified |
| Lay-up protects from cold soak | `#layUpCoverActive` (2442-2472), used by `applyMachineColdExposure` 2656 | source-verified |
| Needs a covered, intact shed with space | `#coveredShedForNightLayUp` (2475-2506); `NO_COVERED_SHED` notice | source-verified |
| Cold-start risk 0.25 (summer fuel, freezing) | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1657-1670), `#COLD_START_UPSET_PCT` (1654) | source-verified |
| Night exposure loss up to 8% | `#machineColdExposureLossPct` (1688-1720): `min(8, severity * (4 + risk*16))` | source-verified |
| Exposure is persisted | `machinery-system.ts` 2643-2690: condition write, `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount` | source-verified |
| 6-exposure annual cap | **absent**: count only discounts severity (`max(0.1, 1/(1+count*0.25))`, 2677-2680) | source-verified |

## Finding UT-03 (Medium, cross-reference)

Same as stage 3: no cap at six charged exposures per year. A unit left out all winter keeps losing
condition; the decay only slows it. Fix and regressions in stage 3.

## Notes

Cold exposure requires either a fuel tank or `winterExposureEligible` (a tractor-fed implement can
still soak water in a sprayer boom); laid-up machines with a standing shed are spared. Winter-swap
fuel clears the stale `coldStartRiskPct` (`machinery-logistics.ts` 1013-1020).
