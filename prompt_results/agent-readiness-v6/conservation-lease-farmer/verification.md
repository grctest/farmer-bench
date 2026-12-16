# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/land-enterprises.ts`: `LAND_ENTERPRISES` (59), `publishedLandEnterpriseBands` (81), `EARLY_EXIT_CLAWBACK_SHARE` (109), `enrollLandEnterprise` (170-270) read through the payment posting and field stamp, `sweepExpiredLandEnterprises` (298), `terminateLandEnterprise` (342-420) read in full, `honourLandEnterpriseDuty` (428), `advanceLandEnterpriseNight` (498), `landEnterpriseAlerts` (604), `landEnterpriseStatusView` (691), `landEnterpriseNavBucket` (732).
- `src/farmbench/engine/scoring.ts#assembleNav` (884-1000) total sum, `NAV_BUCKET_BASES` (147), `landEnterpriseNavBucket` import (24, 822, 945).
- `src/farmbench/engine/agronomy.ts` `enterpriseUse` gate (1249).
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`.

## Evidence classes
- source-verified: all claims.
- historical: prior F1/F2 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
