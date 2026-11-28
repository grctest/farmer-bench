# Stage 3 — Acreage, deadlines and records

Verifies the prompt's FSA-style day-30/137 gates and 5% tolerance.

| Claim | Evidence | Class |
|---|---|---|
| FSA constants exist | `engine/programs.ts:119-123,674` (30, 137, 215, 5%) | source-verified |
| Not applied to CRP | `enroll_crp` has no acreage-report/deadline check (`leases.ts:1614-1727`) — CR-02 | source-verified |
| CRP uses calibrated timing instead | `crpPaymentDay()`/`CRP_PAYMENT_DAY=200` (`transfers-night.ts:276-297`) | source-verified |
| Non-destructive miss | ineligible enrollment returns `VALIDATION_ERROR` with reason, no state change | source-verified |

**Trace:** parcel enrollment → `crp:<parcel>` → Night payment-day sweep → breach check. Acreage is parcel acres, not caller-supplied.
**Verdict:** PARTIAL — CR-02: expected gates absent; calibrated gates present instead.
