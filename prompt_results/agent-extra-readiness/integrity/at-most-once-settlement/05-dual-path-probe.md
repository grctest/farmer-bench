# Stage 5 — Dual-path probe

## Question

Hitting both paths on one verified record, how many cash credits and ledger postings occur?

## Runtime-probed results (seed 1, two orders)

| Order | Step 1 | Step 2 | Step 3 | Total credits |
|---|---|---|---|---|
| Explicit first | `settle_ecosystem_credits` → +180,000¢, 1 posting, note set | repeat → `ALREADY_SETTLED`, 0/0 | Night sweep → 0/0, status `expired` | **1** |
| Night first | Night sweep → +10,000¢ (stored quote), 1 posting, note set, status `expired` | explicit tool → `NOT_VERIFIED`, 0/0 | second sweep + `advanceFinancialLifecycles` → 0/0 | **1** |

Both orders produced exactly one `other_income` posting and one cash debit. The amounts differ because the two orders used different payment sources (catalog price vs stored quote) — see F2.

## Verdict

**Passes the at-most-once check** in both orders. No double-credit finding.
