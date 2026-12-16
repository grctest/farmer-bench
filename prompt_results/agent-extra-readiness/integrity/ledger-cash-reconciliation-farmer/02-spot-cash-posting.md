# Stage 2 — Spot cash posting

Question: does a cash sale post to the ledger and move `finance.cashCents` by exactly the same amount?

## What works

- Every sale path posts through `src/farmbench/engine/ledger.ts#postLedgerEntry`, which validates entries, requires total debits to equal total credits and appends a monotonic `POST-` id before `assertLedgerBalanced(next)` (source-verified, lines 150–270).
- Handlers that move cash derive the new `finance.cashCents` from the posted journal with `accountBalanceCents(ledger, 'cash')` (e.g. `src/farmbench/tools/registry/info-common.ts#payCash`, the consultation and advice handlers, `sell_spot` settlement), so the two move together.
- A posting that does not balance throws before state changes.

## What is broken or missing

- `postLedgerEntry` cannot check cash equality itself (it does not see finance state); the equality is enforced at the next hub check. A handler that posts and forgets to sync would be rejected at commit, not at post (F1).

## Evidence

- Source-verified: `ledger.ts` lines 150–270; `info-common.ts#payCash`.
