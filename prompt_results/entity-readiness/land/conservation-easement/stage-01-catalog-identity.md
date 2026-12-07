# Stage 1: Catalog identity

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Enterprise row | `land-enterprises.ts:63-82` `LAND_ENTERPRISES` | source-verified |
| Conservation profile | `land-enterprises.ts:64-72` `conservation_easement`: `annualPaymentCentsPerAcre: 6_500`, `restrictsCropping: true`, `accountId: 'gov_payments'`, `dutyDueDay: 120`, `paymentDueDay: 30` | source-verified |
| Published bands | `land-enterprises.ts:85-107` `publishedLandEnterpriseBands` includes `earlyExitClawbackShare`, `paymentAuthority: 'enrollment'` | source-verified |
| Id guard | `land-enterprises.ts:116-118` `isLandEnterpriseId` | source-verified |
| Tool | `tools/registry/land-enterprises.ts:22-62` `enroll_land_enterprise` (aliases `fieldId`/`field_id`, `kind`, `acres`) | source-verified |

The row loads with its annual rate, duty day and payment day from the engine
constant; the tool advertises the accepted kinds and bands on an unknown kind.
`paymentAuthority: 'enrollment'` documents that the payment is booked at
enrollment time (see [stage-04-payment.md](stage-04-payment.md)).

Stage 1 verdict: **fully functional**.
