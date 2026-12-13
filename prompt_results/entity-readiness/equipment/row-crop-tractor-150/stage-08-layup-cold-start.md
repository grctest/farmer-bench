# Stage 8 - Winter lay-up and cold start

Verdict: **Partially functional** (RT1-03).

## Claim under test

`lay_up_machine` posts 8,500c and `applyMachineLayUp` runs at Night; summer diesel in a freeze
carries `coldStartFailureRisk` 0.25; `machineColdExposureLossPct` may take up to 8% per night for
at most 6 exposures a year; these consume persisted state, not just a notice.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 8,500c lay-up | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (2390), posting 2530-2545; `lay_up_machine` tool | source-verified |
| Night invocation | 682-686 | source-verified |
| Lay-up protects | `#layUpCoverActive` (2442-2472), used 2656 | source-verified |
| Covered intact shed required | `#coveredShedForNightLayUp` (2475-2506); `NO_COVERED_SHED` | source-verified |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1657-1670), `#COLD_START_UPSET_PCT` (1654) | source-verified |
| Up to 8%/night | `#machineColdExposureLossPct` (1688-1720) | source-verified |
| Persisted condition and counters | `machinery-system.ts` 2643-2690 (`coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount`) | source-verified |
| 6-exposure cap | **absent** (2677-2680 only discounts) | source-verified |

## Finding RT1-03 (Medium, cross-reference)

No annual cap at six charged exposures; decay slows but never stops the loss. Fix and regressions
in stage 3.

## Notes

Lay-up is automatic in the freezing season for idle machines when shed space exists, and an
explicit `lay_up_machine` request is also available. A cold soak of a tractor-fed implement is
possible even with no fuel tank via `winterExposureEligible`.
