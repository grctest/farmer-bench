# Stages 5-7 - Period close, unbalanced probe, post-close probe

Lens: does `closePeriod` seal the period, is an unbalanced posting rejected, and is a post-close
mutation blocked?

## Stage 5 - Period close

**What `closePeriod` does** (`src/farmbench/engine/ledger.ts:545-600`):

- For each income account with a balance, add the opposite entry; for each expense account,
  the opposite entry; accumulate `closeTotal`.
- If there are no entries, return `{ ...ledger, closed: true, closedAtTick }` (`:580-582`)
  without checking balance (LED-04).
- Otherwise post the closing entries (with retained earnings as the balancing leg) through
  `postLedgerEntry`, then mark `closed: true`, `closedAtTick` (`:583-599`).

The ledger-level seal is real: after `closePeriod`, `postLedgerEntry` rejects (tested at
`tests/unit/engine/ledger.test.ts:57-66`).

**What the live tool does.** `close_period`
(`src/farmbench/tools/registry/finance-tax.ts:380-430`) calls `closePeriod` (`:392`) and then
stores `const postableLedger = { ...ledger, closed: false };` (`:397`) into state (`:399-401`).
The seal is disarmed in the same call that sets it. The `period_closed:<year>` marker only
prevents a second close (`:383-390`, `:402-405`), and `get_balance_sheet` documents the result:
"The ledger stays postable after a close by design" (`finance-tax.ts:449-453`).

This contradicts `lat.md/finance.md:15` ("Closing a period freezes further postings") and the
audit lens. Consequence: post-close income/expense can never be closed into retained earnings
for that year (the marker refuses a second close), so period profit and retained earnings drift.

## Stage 6 - Unbalanced probe (source)

`postLedgerEntry` rejects an unbalanced posting twice: `validateEntries` rejects unknown,
repeated or non-positive entries (`ledger.ts:604-623`); then `assertLedgerBalanced(next)` throws
if the posting's debits != credits (`:255`). Unit coverage:
`tests/unit/engine/ledger.test.ts:68-`; property coverage:
`tests/property/engine/ledger.test.ts:68` ("every accepted posting stream balances and
reconciles"). No unbalanced posting can enter the journal through the API. No runtime probe was
run.

## Stage 7 - Post-close probe (source)

At the ledger level, a post-close mutation is blocked (`ledger.ts:160-164`;
`tests/unit/engine/ledger.test.ts:57-66`). Through the only live closer, it is allowed: the tool
returns an unsealed ledger (LED-01). Any later finance tool or Night settlement posts into the
same journal. No persisted closed-period state is consulted by `postLedgerEntry` beyond the
boolean it receives, and `closedAtTick` is never read as a watermark.
