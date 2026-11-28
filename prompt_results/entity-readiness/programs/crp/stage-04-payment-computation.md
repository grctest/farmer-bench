# Stage 4 — Payment computation

Verifies the payment authority and quote consistency.

| Claim | Evidence | Class |
|---|---|---|
| Night authority is calibrated | `engine/finance/transfers-night.ts#crpRentalNight:358-360` uses `crpAnnualPaymentCents(parcel.acres)` and `CALIBRATED_PROGRAMS.crp.annualCapCents` | source-verified |
| `postFsaArcPlc` does not pay CRP | filter `arc_plc:` only (`programs.ts:1222-1225`) | source-verified |
| Enrollment quote provisional | `CRP_PAYMENT_CENTS_PER_ACRE = 15_000` (`leases.ts:69,1718`) — CR-01 | source-verified |
| Integer cash posting | `applyEffects` ledger `cash` debit / `gov_payments` credit (`transfers-night.ts:367-390`) | source-verified |

**Trace:** `crp:<parcel>` → Night sweep → calibrated amount capped annually → ledger → `crp_paid:<year>` guard.
**Verdict:** PASS with CR-01 (quote drift).
