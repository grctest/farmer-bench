# Stage 5: Exit and clawback

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Termination | `land-enterprises.ts:341-406` `terminateLandEnterprise` | source-verified |
| Clawback share | `:113` `EARLY_EXIT_CLAWBACK_SHARE = 0.2` | source-verified |
| Clawback amount | `:353-355` `round(annualPaymentCents * 0.2)` | source-verified |
| Funds guard | `:356-358` `INSUFFICIENT_FUNDS` | source-verified |
| Ledger posting | `:359-375` debit `gov_payments`, credit `cash` (cash decreases) | source-verified |
| Acres restored | `:377-388` deletes `enterpriseUse`/`enrolledAcres` |
| Expiry sweep | `:301-338` `sweepExpiredLandEnterprises` frees flags (Night `:479`, and on enroll) |
| Duty honour | `:409-470` `honourLandEnterpriseDuty` (specific `UNKNOWN_DUTY`, `ALREADY_RESOLVED`, `DUTY_OVERDUE`) | source-verified |
| Duty breach clawback | `:474-562` `advanceLandEnterpriseNight`: `min(cash, annual*0.2*breached/total)`, marks `breached` | source-verified |
| Night caller | `events.ts:1228` `advanceLandEnterpriseNight(next, clock)` | source-verified |
| Tool | `tools/registry/land-enterprises.ts:64-93` `terminate_land_enterprise`, `:94-122` `honour_land_enterprise_duty` | source-verified |

Early exit claws back exactly the published 20% once (the enrollment is removed
so a second terminate returns `UNKNOWN_ID`). A duty that is merely left
unhonoured is not notice-only: the Night sweep posts the clawback and marks the
duty `breached`, so it cannot post twice.

Land-value note (F-03): `landMarketValueCents` is not reduced for the cropping
restriction while the payment bucket is excluded from assets; whether easement-
encumbered land should be marked down is an unverified intent, recorded as Low.

Stage 5 verdict: **fully functional**.
