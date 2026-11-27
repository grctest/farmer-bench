# Stage 7 — Profit

Verdict: **Not verifiable** from source alone.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Certified sale, credit settlement and program tools are single registrations (source-verified) |
| Reachable | Pass | All premium/credit/payment prerequisites have enabling tools (source-verified) |
| Executed | Pass | Ledger postings for premiums, registry fees, clawbacks and payments (source-verified) |
| Effective | Pass | `resolveCertificationSale`, `ecosystemCreditPaymentCents`, `postFsaArcPlc` derive values from state/catalog (source-verified) |
| Observable/recoverable | Pass | Status reads and notices (source-verified) |
| Settled/durable | Pass | `scoreFarmRun` includes inventory/NAV; invariants live (source-verified) |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day reconciliation of fees/labor/premiums/credits/payments/clawbacks to NAV; 18% organic tier unreachable |

## Trace

Certification fees, record labor, registry fees, program costs, premiums, credits, payments and clawbacks all post through `postLedgerEntry` and are included in `scoreFarmRun` (`engine/scoring.ts:968`). Source arithmetic establishes that the 18% organic tier cannot certify inside 365 days and that 9%/12% alternatives are reachable; it does not establish that a second filing/credit cycle is profitable under a fixed seed. No runtime probe was run; no profitability claim is made.
