# Stage 4 — Payment computation (CRP)

**Bottom line: PARTIAL (CR-01).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `enroll_crp` returns `annualPaymentCents` (`leases.ts:1738`); `get_programs` returns `paymentDay`, `annualCapCents`, contract years (`observe.ts:1357-1364`). |
| Reachable | PASS | Both reads follow enrollment; caller cannot set a rate. |
| Executed | PARTIAL | Enrollment quote uses the provisional constant `CRP_PAYMENT_CENTS_PER_ACRE = 15_000` (`leases.ts:69,1738`); settlement uses a different authority. |
| Effective | FAIL for parity | `crpAnnualPaymentCents(acres)` (`calibrated-finance.ts:389-395`) = `min(cap, round(acres × midpoint(24,500,29,000)))` → 26,750¢/acre at midpoint; cap 5,000,000¢ (`calibrated-finance.ts:340`, `transfers-night.ts:303`). |
| Observable | PARTIAL | The quote is shown but its divergence from the posted cash is not disclosed. |
| Settled | PASS | Ledger post `cash` debit / `gov_payments` credit at `transfers-night.ts:386-407`. |
| Repeatable | NOT PROBED | — |

**Arithmetic (source-derived, not runtime-probed).** For a 35-acre parcel: quote = 35 × 15,000 = 525,000¢; calibrated Night amount = 35 × 26,750 = 936,250¢ (under the 5,000,000¢ cap). The two published numbers disagree, establishing CR-01 without a dispatcher call.

**Verified-correct boundary.** `postFsaArcPlc` (`engine/programs.ts:1219-1396`) filters only `arc_plc:` keys (`:1222-1225`) and cannot pay CRP. `allocateExtendedPrograms` (`programs.ts:463-495`) is advisory; it is re-exported from `public/engine.ts:277` and `public/engine-finance.ts:206` but has no dispatcher caller.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **payment computation**, the current source is partially functional: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The open item on this stage is CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard). No runtime provider or full test suite was run.
