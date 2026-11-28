# Stage 7 — Profit (certified + ecosystem services)

**Verdict:** Reconciliation mechanics are live; persona economics are constrained by the premium horizon (F09-01) and remain **Not verifiable** without a run.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Ledger one-time postings | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | pass |
| NAV and outcomes | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | pass |
| Certification fee/premium balance | `certifications.ts#resolveCertificationSale:884` | source-verified | pass |
| Credit/clawback balance | `ecosystem-markets.ts#ecosystemCreditPaymentCents:563`, `#ecosystemPendingClawbackCents:638` | source-verified | pass |
| In-season 18% premium | arithmetic at `certifications.ts#certificationUnreachableThisRun:176` | source-verified | **F09-01** |

## Complete trace

- **Exposed / reachable / executed:** all fee, premium, credit and payment paths have public tools and live Night callers.
- **Effective:** fees debit once, premiums/credits credit once; clawbacks debit reversals; `ecosystemCreditsNavCents` books unsettled value once.
- **Observable/recoverable:** obligations and record gaps are disclosed; recovery paths exist for missing records and conflicts.
- **Settled/durable:** balanced postings; `assertOperationsLogState`/`assertAdvancedSystemsState` bound records; snapshots survive ticks/year.
- **Repeatable/economical:** a second filing/credit cycle is mechanically repeatable. Economic verdict is **Not verifiable**: the multi-year premium is unreachable by source arithmetic, reduced tiers carry smaller premiums (9%/6%), and no fixed-seed 365-day reconciliation was executed.
- **Finding link:** F09-01.
