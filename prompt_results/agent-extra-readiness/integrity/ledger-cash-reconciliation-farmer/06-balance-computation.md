# Stage 6 — Balance computation

**Question:** is `accountBalanceCents` the authoritative ledger sum used by the equality check?

**Docs:** `lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub`.

## What works

- `src/farmbench/engine/ledger.ts#accountBalanceCents` (lines 418–435) resolves the account definition from `CHART_OF_ACCOUNTS` and returns `debits - credits` for asset/expense accounts (cash is an asset) and `credits - debits` for liabilities/equity/income. It throws on an unknown account or a missing account row instead of returning zero.
- The cash equality check uses exactly that function on the `cash` account (`src/farmbench/engine/state/invariants.ts` lines 247 and 1235).
- `assertLedgerBalanced` (ledger.ts lines 438–514) is stronger than a debit/credit total: it re-validates every posting's entries, rejects duplicate once keys, and requires each stored `LedgerAccountState` row to equal the journal's projection exactly, catching a forged row or a posting to an unregistered account. `postLedgerEntry` calls it after every posting (line 264), and the full hub calls it before the cash equality (invariants.ts line 1234).
- Posting ids are monotonic and survive rollback (`nextPostingSequence`, lines 215–265), and the hub checks the sequence is ahead of the journal (invariants.ts lines 1238–1261).

## What is broken or missing

- **The every-tick tier trusts the account rows.** `assertSummaryInvariants` (invariants.ts lines 243–252) compares `accountBalanceCents(state.ledger, 'cash')` with `finance.cashCents` but does not call `assertLedgerBalanced` first. The value is the aggregate row, not the journal sum, so a corrupted row that matches finance cash would pass the summary tier; the full hub (which projects the journal) runs only at tool commits, Night closes and persisted reads. In the normal flow every posting already ran `assertLedgerBalanced`, so this is a defence-in-depth gap, not a live exploit.
- `accountBalanceCents` reads `ledger.accounts` linearly per call (`find`) and `assertLedgerBalanced` re-scans the whole journal on every posting, so posting cost grows quadratically over a 365-day season. This is a performance risk for the long-horizon run, not measured here (no benchmark was run).

## Evidence

- source-verified: `src/farmbench/engine/ledger.ts#accountBalanceCents`, `#assertLedgerBalanced`, `#postLedgerEntry`; `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants`, `#assertLedger`.
- static-chain: `runTick` → `assertSummaryInvariants` → `accountBalanceCents(ledger,'cash') === finance.cashCents`; `invokeToolCore` → `assertStateInvariants` → `assertLedger` → `assertLedgerBalanced` + equality.
