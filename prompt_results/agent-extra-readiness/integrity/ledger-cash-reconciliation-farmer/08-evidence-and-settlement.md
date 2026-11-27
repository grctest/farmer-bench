# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show cash and ledger reconciling at every posting, or is the check advisory?

## Intended contract

`lat.md/finance.md#Ledger`, `lat.md/validity.md`: reconciliation is live and observable after every posting.

## Evidence

- **Runtime-probed:** two seed-1 postings reconciled exactly; injected mismatch survived a tool commit but was rejected at Night, so the check is live at the Night boundary and advisory at the tool boundary.
- **Source-verified:** `assertLedger` covers cash and term loans; receivables/deferred-pay cross-check absent (F3). No full 365-day season replay was executed in this audit; the "every posting at day close" claim is supported by postings probed plus the Night gate, not by a full-year trace.

## Verdict

**PARTIAL.** Reconciliation is real but not universal. Findings F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
