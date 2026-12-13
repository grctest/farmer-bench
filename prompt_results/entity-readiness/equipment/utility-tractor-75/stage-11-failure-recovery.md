# Stage 11 - Failure modes and recovery

Verdict: **Fully functional** (source-verified), with one wording note.

## Claim under test

Breakdown, empty tank, grounded field, cold-start refusal, overdue calibration, missing parts,
lien-blocked sale and rejected configure each return a specific, non-destructive code with an
actionable next tool; a rejected work order rolls back without consuming hours, cash or inventory
and cannot crash the harness.

## Evidence matrix

| Failure | Code / behaviour | Evidence | Class |
|---|---|---|---|
| Breakdown | `outOfService`, order paused, `MACHINE_GROUNDED`/breakdown notice | `machinery-system.ts` 495-515, 550-570, 640-660; `repair_machine` / `schedule_maintenance` | source-verified |
| Empty tank | order paused `machine refuel - tank dry`; tank stops at the 5 L reserve | `machinery-system.ts` 590-600; `fuelBurnAgainstReserve` 1562-1587; `refuel` tool | source-verified |
| Grounded field | `FROZEN_GROUND` notice, order paused, `get_field_status` named | `machinery-system.ts` 630-650 | source-verified |
| Cold start | not a refusal: elevated breakdown probability plus persisted `coldStartRiskPct` and alert; recovery is winter diesel or lay-up | `machinery-system.ts` 380-390, 495-530; `coldStartFailureRisk` 1657-1670 | source-verified |
| Overdue calibration | `TYRES_UNCALIBRATED` notice; fuel uplift | `machinery-system.ts` 1002-1030, 1473-1483 | source-verified |
| Missing parts | repair quote `partsStatus: ordered`, downtime includes the parts delay | `machinery-system.ts` 495-515; `repairDowntimeDays` 1047-1076 | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` + `enablingTool: 'release_lien'` | `machinery-auction.ts` 183-196, 415-428 | source-verified |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE` / `UNKNOWN_IMPLEMENT` / `WRONG_ATTACHMENT` / `LOADER_OVERLOAD` with reason | `checkMachineConfigure` 885-1000; `ConfigureCode` 862-868 | source-verified |
| Non-destructive rejection | tool result returns the input state on every rejection branch | handler convention across `machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts` | source-verified |
| No harness crash | all inputs validated with typed results; invariants assert on post-invoke state (`src/farmbench/runner/dispatcher.ts`) | source-verified |

## Notes

The brief's "cold-start refusal" is not a refusal in today's source: a cold start raises
breakdown odds and publishes a risk percentage. That is a documentation drift, not a dead path.
