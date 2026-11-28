# Stage 5 — Night posting and once-only settlement

Verifies the now-live CRP rental sweep.

| Claim | Evidence | Class |
|---|---|---|
| Night caller wired | `crpRentalNight` (`finance/transfers-night.ts:282`) invoked at `engine/finance-system.ts:137` | source-verified |
| Payment day | `clock.day === crpPaymentDay() || clock.day === CRP_PAYMENT_DAY` (`:297`) | source-verified |
| Once per year | `crp_paid:<year>` fund flag checked and set (`:294-295,395-400`) | source-verified |
| Breach path | cash-crop stand on parcel → lease clawback or 25,000¢ fine + `CRP_BREACH` notice + unenroll (`:317-356`) | source-verified |
| Ledger once | one `applyEffects` post per parcel, cash recomputed by ledger | source-verified |

**Trace:** Night → due-day check → enrolled parcels → breach/lease checks → calibrated cash post → paid flag → NAV.
**Verdict:** PASS — prompt's "absence of CRP payment" is now-fixed.
