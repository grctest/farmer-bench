# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason`.
- Once-only: repair keys, upkeep tick keys, custom-work keys.
- **Gap F-09-02 (Medium, repeat)**: upkeep accrual can stop early for the year, so carried debt is under-settled though durable.
- **Gap F-09-01 (Medium, repeat)**: a missing service baseline hides overdue service, so the hazard uplift and any service-driven consequence are not settled for that machine.
- No double repair charge or phantom capacity slot was found.
