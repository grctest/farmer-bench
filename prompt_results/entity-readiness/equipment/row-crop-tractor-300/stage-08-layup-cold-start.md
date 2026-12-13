# Stage 8 - Winter lay-up and cold start

Verdict: **Partially functional** (RT3-03).

## Claim under test

`lay_up_machine` posts 8,500c and Night runs `applyMachineLayUp`; summer diesel in a freeze carries
0.25 cold-start risk; cold exposure may take up to 8%/night for at most 6 exposures a year; these
consume persisted state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 8,500c lay-up | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (2390), posting 2530-2545; `lay_up_machine` tool | source-verified |
| Night invocation | 682-686 | source-verified |
| Lay-up protects | `#layUpCoverActive` (2442-2472), used 2656 | source-verified |
| Shed requirement | `#coveredShedForNightLayUp` (2475-2506); `NO_COVERED_SHED` | source-verified |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1657-1670) | source-verified |
| Up to 8%/night | `#machineColdExposureLossPct` (1688-1720) | source-verified |
| Persisted condition/counters | `machinery-system.ts` 2643-2690 | source-verified |
| 6-exposure cap | **absent** (2677-2680 only discounts) | source-verified |

## Finding RT3-03 (Medium, cross-reference)

No annual cap at six charged exposures. Fix and regressions in stage 3.
