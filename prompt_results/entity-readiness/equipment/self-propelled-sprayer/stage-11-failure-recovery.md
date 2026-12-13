# Stage 11 - Failure modes and recovery

Verdict: **Fully functional** (source-verified).

## Claim under test

Breakdown, empty tank, overdue calibration (`SPRAYER_UNCALIBRATED`), uncertified applicator,
drift/bee-hazard rejection, grounded field, cold-start refusal, missing parts and lien-blocked sale
each return a specific, non-destructive code with an actionable next tool; a rejected spray order
rolls back without consuming chemical, hours, cash or inventory and cannot crash the harness.

## Evidence matrix

| Failure | Code / behaviour | Evidence | Class |
|---|---|---|---|
| Breakdown | `outOfService`, order paused, repair/maintenance named | `machinery-system.ts` 495-515, 550-570, 640-660 | source-verified |
| Empty tank | pause `machine refuel - tank dry`; reserve kept | 590-600; `fuelBurnAgainstReserve` 1562-1587 | source-verified |
| Overdue calibration | `SPRAYER_UNCALIBRATED` + crop_protection waste posting | 1281-1340 | source-verified |
| Uncertified applicator | `NOT_CERTIFIED` (sprayer_applicator) / `REGULATORY_BLOCK` (WPS) | `registry-work-order-activation.ts` 369-397 | source-verified |
| Drift / bee hazard | `PRECONDITION_FAILED` with `get_drift_risk`; label violation/efficacy cut in standard mode, hard block in strict | `field-work.ts` 391-410, 374; `application-constraints.ts#sprayDriftDecision` | source-verified |
| Grounded field | `FROZEN_GROUND`; `get_field_status` | `machinery-system.ts` 630-650 | source-verified |
| Cold start | probabilistic uplift + `coldStartRiskPct`; winter diesel/lay-up recover | 380-390, 495-530; `coldStartFailureRisk` 1657-1670 | source-verified |
| Missing parts | `partsStatus: ordered`; downtime includes delay | 495-515; `repairDowntimeDays` 1047-1076 | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` | `machinery-auction.ts` 183-196, 415-428 | source-verified |
| Non-destructive | rejection branches return the input state | handlers | source-verified |

## Notes

A spray order refused by the drift gate or certification gate consumes no chemical: both checks run
before the product draw. "Cold-start refusal" is a risk uplift, not a rejection code.
