# 03 — Balance check

**Stage question:** trace `assertLedgerBalanced`; is it invoked on every posting path, not just in
tests?

## What works (source-verified + runtime-probed)

`src/farmbench/engine/ledger.ts#assertLedgerBalanced` (line 438) checks:

- global `debits === credits` over account rows;
- every journal posting individually balances and passes `validatePostingEntries`;
- every `onceKey` is non-empty and unique across the journal;
- each stored account row exactly equals its journal projection (forged rows fail);
- no journal entry targets an unregistered account.

**Live-caller chain (all in `src/`):**

| Caller | Where | When |
|---|---|---|
| `postLedgerEntry` (self-check) | `ledger.ts:264` | every accepted posting, before returning |
| `closePeriod` | `ledger.ts:614` | before closing income/expense |
| `assertLedger` | `src/farmbench/engine/state/invariants.ts:1311` | `assertStateInvariants` |
| `assertStateInvariants` | `src/farmbench/runner/dispatcher.ts:1660` | after **every** state-changing tool call |
| `assertStateInvariants` | `src/farmbench/engine/tick.ts:122` | every validated tick |
| scripted runner | `src/farmbench/runner/scripted.ts:984` | post-run check |
| server route | `src/_elysia/app/src/routes/runs.ts:908` | persisted-read check |

So `assertLedgerBalanced` guards both every write (inside `postLedgerEntry`) and every state
boundary (invariant hub). It is not test-only.

**Runtime probe (tamper):** on a copy of the post-sale ledger, adding 1 cent to the first account
row made `assertLedgerBalanced` throw
`ledger does not balance: debits 10620376 != credits 10620375`; the live ledger passed. The
balance-sheet identity also held:
`assetsCents 10620375 === liabilities 0 + equity 10308000 + retainedProfit 312375`.

## What is broken or missing

Nothing in the balance check itself is broken. The only seam gap is the same as 05/07:
`assertLedgerBalanced` validates that totals balance, but it has **no notion of a closed period**
— it never rejects a journal whose postings fall after a closed watermark, because the watermark
is dropped by the next posting.

## Fix

- No change needed to `assertLedgerBalanced`'s arithmetic checks.
- (Related) If period immutability is kept as a hub invariant, read a persisted closed-year record
  from the ledger rather than the transient `closedAtTick`, so the assertion can see the violation.

