# Stage 8 - Winter lay-up and cold start

Verdict: **Partially functional** (SP-03).

## Claim under test

`lay_up_machine` posts 8,500c and Night runs `applyMachineLayUp`, including draining and protecting
the spray system; summer diesel in a freeze carries 0.25 cold-start risk; cold exposure may take up
to 8%/night for at most 6 exposures a year; these consume persisted state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 8,500c lay-up | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (2390), posting 2530-2545; `lay_up_machine` tool | source-verified |
| Night invocation | 682-686 | source-verified |
| Sprayer lay-up stamps and drains residue | 2515-2530 (`sprayerLayUp`), 2550-2560, `drainSprayerForLayUp`; `SPRAYER_BOOM_DRAINED` notice | source-verified |
| Lay-up protects from cold soak | `#layUpCoverActive` (2442-2472), used 2656 | source-verified |
| Shed requirement | `#coveredShedForNightLayUp` (2475-2506) | source-verified |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1657-1670); sprayer water-freeze shares the band (`#sprayerWaterFreezeRisk` 1672-1686) | source-verified |
| Up to 8%/night | `#machineColdExposureLossPct` (1688-1720) | source-verified |
| Persisted state | `machinery-system.ts` 2643-2690 | source-verified |
| 6-exposure cap | **absent** (2677-2680 only discounts) | source-verified |

## Finding SP-03 (Medium, cross-reference)

No annual cap at six charged exposures. Fix and regressions in stage 3.
