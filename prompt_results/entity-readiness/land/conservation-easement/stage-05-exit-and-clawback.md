# Stage 05 — Exit and clawback

**Stage verdict:** Fully functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `terminateLandEnterprise` restores acres and `enterpriseUse` | `land-enterprises.ts:322-334` | source-verified |
| `EARLY_EXIT_CLAWBACK_SHARE = 0.2` debited once | `:77,299-321` | source-verified |
| Insufficient cash rejects non-destructively | `:302-304` | source-verified |
| Duty breach clawback and enabling tool | `:420-508`; `landEnterpriseAlerts:526-546` | source-verified |
| Expired enrollment freed; same-year re-enroll blocked | `sweepExpiredLandEnterprises:248-284`; `:151-158` | source-verified |
| NAV counts active enrollment once | `landEnterpriseNavBucket:630-646`; `scoring.ts:596` | source-verified |

**Trace:** `terminate_land_enterprise` → handler → `terminateLandEnterprise` → ledger debit → field freed → NAV recompute. Breach path: Night → `advanceLandEnterpriseNight` → one clawback per breached duty + notice with enabling tool.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `land-enterprises.ts#LAND_ENTERPRISES.conservation_easement / #enrollLandEnterprise / #advanceLandEnterpriseNight`. No dispatcher probe, live provider, `bun test` or full suite was run.
