# Stage 3 — Receivable posting

## Question

Does a deferred payment post a receivable without disturbing cash, then settle into cash at Night?

## Intended contract

`lat.md/finance-night.md`: receivables and deferred pay post through the ledger and settle at their Night point.

## Evidence

- **Source-verified:** `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS:62` includes `receivables`; marketing contracts carry `receivableCents` for `deferred_pay` (`state/invariants.ts:1444-1460`).
- **Source-verified gap:** `assertLedger` (`state/invariants.ts:986-1000`) checks **only** `accountBalanceCents(ledger,'cash') === finance.cashCents` and term loans; there is no check tying `accountBalanceCents(ledger,'receivables')` to the sum of contract `receivableCents`. Contract fields are validated in isolation at `invariants.ts:1444-1522`.
- **Runtime-probed:** the specific deferred-pay → Night settlement path was not driven in this audit; the equality claim for receivables is therefore source-verified only, and the missing cross-check is recorded as F3.

## Verdict

**Unverified end-to-end and unguarded.** Finding F3 in [findings-and-fixes.md](findings-and-fixes.md).
