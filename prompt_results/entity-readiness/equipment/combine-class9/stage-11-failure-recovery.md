# Stage 11 - Failure modes and recovery

Verdict: **Fully functional** (source-verified).

## Claim under test

Breakdown, empty tank, full grain tank, mismatched header, out-of-window settings, overdue
calibration, rock ingestion, muddy/frozen field, cold-start refusal, missing parts, a 35-day-lead
acquisition arriving after harvest and lien-blocked sale each return a specific, non-destructive
code with an actionable next tool; a rejected harvest rolls back without minting a lot or consuming
hours/cash/inventory and cannot crash the harness.

## Evidence matrix

| Failure | Code / behaviour | Evidence | Class |
|---|---|---|---|
| Breakdown | `outOfService`, order paused, repair/maintenance named | `machinery-system.ts` 495-515, 550-570, 640-660 | source-verified |
| Empty tank | pause `machine refuel - tank dry`; reserve kept | 590-600; `fuelBurnAgainstReserve` 1562-1587 | source-verified |
| Full grain tank | pass stops; unload path named | `unload_grain`; `splitGrainLotForUnload` 1865+ | source-verified |
| Mismatched header | `IMPLEMENT_INCOMPATIBLE` + `configure_machine` | `harvest.ts#headerMismatchAtOrder` (475-499) | source-verified |
| Out-of-window settings | bounded rotor loss/dock | `combineRotorLossPct` (1799-1826), `crackedGrainDockPct` (1828-1853) | source-verified |
| Overdue calibration | calibration notice + base-loss consequence | `applyCalibrationConsequences`; `calibration.ts` | source-verified |
| Rock ingestion | 25,000c + 2 downtime days, out of service | `harvest.ts` 501-545; `crop-completion-harvest.ts` 858, 1423 | source-verified |
| Muddy/frozen | wear multipliers; `FROZEN_GROUND` pause | `weatherWearMultiplier` 218-242; `machinery-system.ts` 630-650 | source-verified |
| Cold start | probabilistic uplift + `coldStartRiskPct`; winter diesel/lay-up recover | 380-390, 495-530; `coldStartFailureRisk` 1657-1670 | source-verified |
| Missing parts | `partsStatus: ordered`; downtime includes delay | 495-515; `repairDowntimeDays` 1047-1076 | source-verified |
| 35-day lead after harvest | `LEAD_TIME_EXCEEDS_HORIZON` at purchase; delivery gated by `machineDelivered` | `buy_machine` ~980; `#machineDelivered` (747-756) | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` | `machinery-auction.ts` 183-196, 415-428 | source-verified |
| Non-destructive | rejection branches return the input state | handlers | source-verified |

## Notes

"Cold-start refusal" is a risk uplift, not a rejection code, in current source.
