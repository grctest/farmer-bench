# Stage 3 — Night auto-settlement

Question: advance to Night and trace `financial-lifecycle.ts` auto-settlement of the same record.

## What works

- `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` maps expired records: a verified record that is already settled is marked `expired` without payment; otherwise a programme-priced payment is posted with the same `ecosystemSettlementOnceKey`, the marker is written, status becomes `expired`, and one stable notice id `NOTICE-ECOSYSTEM-SETTLED-<id>` is pushed (source-verified, lines 244–300).
- Because `postLedgerEntry` short-circuits on an existing once-key, even a lost marker cannot double-credit.
- It is called from the Night lifecycle opener in `finance-system.ts` (documented in `lat.md/finance-night.md#Lifecycle and structure wear`).

## What is broken or missing

- If the once-key exists but the marker does not (e.g., a restored legacy state), the Night path still pushes a "settled automatically for N cents" notice; the cash is correct (no second posting) but the notice claims a new settlement. Cosmetic, since the earlier payment is real.

## Evidence

- Source-verified: `financial-lifecycle.ts` lines 244–300; `ledger.ts#postLedgerEntry` once-key branch.
