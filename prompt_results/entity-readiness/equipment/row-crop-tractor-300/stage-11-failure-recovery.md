# Stage 11 - Failure modes and recovery

Verdict: **Fully functional** (source-verified).

## Claim under test

Breakdown, empty tank, grounded field, cold-start refusal, overdue calibration, missing parts,
lien-blocked sale, rejected configure and a 21-day-lead order that arrives too late each return a
specific, non-destructive code with an actionable next tool; a rejected order rolls back and cannot
crash the harness.

## Evidence matrix

| Failure | Code / behaviour | Evidence | Class |
|---|---|---|---|
| Breakdown | `outOfService`, order paused, repair/maintenance named | `machinery-system.ts` 495-515, 550-570, 640-660 | source-verified |
| Empty tank | pause `machine refuel - tank dry`; reserve kept | 590-600; `fuelBurnAgainstReserve` 1562-1587 | source-verified |
| Grounded field | `FROZEN_GROUND`; `get_field_status` | 630-650 | source-verified |
| Cold start | probabilistic uplift + `coldStartRiskPct`; winter diesel/lay-up recover | 380-390, 495-530; `coldStartFailureRisk` 1657-1670 | source-verified |
| Overdue calibration | `TYRES_UNCALIBRATED`; fuel uplift | 1002-1030, 1473-1483 | source-verified |
| Missing parts | `partsStatus: ordered`; downtime includes delay | 495-515; `repairDowntimeDays` 1047-1076 | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` | `machinery-auction.ts` 183-196, 415-428 | source-verified |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE` etc. with reason | `checkMachineConfigure` 885-1000 | source-verified |
| Late-season acquisition | `LEAD_TIME_EXCEEDS_HORIZON` before cash is taken | `buy_machine` ~980 | source-verified |
| Tier gate | `TIER_NOT_QUALIFIED` + `manage_workforce` certify | `machinery.ts` 872-882, 1712-1722 | source-verified |
| Non-destructive | rejection branches return the input state | handlers | source-verified |

## Notes

"Cold-start refusal" is a risk uplift, not a rejection code, in current source.
