# 02 — Posting

**Stage question:** trace `postLedgerEntry`; does it validate debits equal credits before mutating
state?

## Design intent (doc-verified)

`lat.md/finance.md#Ledger`: "A posting that does not balance is rejected outright, so no subsystem
can mint or lose cents by forgetting a contra leg." `postLedgerEntry` "refuses a closed ledger,
validates each entry, requires total debits to equal total credits, and appends a monotonic
`POST-` sequence".

## What works (source-verified + runtime-probed)

`src/farmbench/engine/ledger.ts#postLedgerEntry` (line 150):

1. **Closed check first** (lines 161–167), before the once-key short-circuit, so a replay at a
   closed tick cannot slip through:
   `if (ledger.closed === true && (ledger.closedAtTick === undefined || clock.ticks <= ledger.closedAtTick)) throw ...`
2. **Once-key idempotency** (lines 168–173) returns the unchanged ledger if the key already exists.
3. **Entry validation** via `validatePostingEntries(entries)` (line 176, defined line 664): at
   least two entries, every account exists in `CHART_OF_ACCOUNTS`, no repeated account, positive
   safe-integer amounts.
4. **Balance check** (lines 177–191) sums debits and credits and throws
   `ledger posting is not balanced: debits X != credits Y` **before** constructing `accounts` or
   appending the posting.
5. **Account projection + monotonic id** (lines 193–263): computes new per-account totals, derives
   `POST-000001`-style ids from `nextPostingSequence` and the highest existing sequence.
6. **Post-append assertion** (line 264): `assertLedgerBalanced(next)` runs before returning.

Live caller reach: `postLedgerEntry` is called from 500+ engine/tool sites (every subsystem that
moves money). No tool or engine path writes `state.ledger.accounts` / `state.ledger.postings`
directly outside `ledger.ts`.

Runtime probe with the public dispatcher: `sell_machine` produced `POST-000002` with
`debit cash 312,375 / credit other_income 312,375`; `finance.cashCents` and
`accountBalanceCents(ledger,'cash')` both moved from 10,000,000 to 10,312,375; all postings
balanced.

## What is broken or missing

- **The closed-period check only rejects the exact tick, not the closed crop year.** A posting at
  `clock.ticks = closedAtTick + 1` is accepted and, worse, rebuilds the ledger without the seal
  fields (see 05 and 07). The doc's "refuses a closed ledger" is true only at the watermark tick.
- **The refusal is thrown as a raw `TypeError`**, so the dispatcher classifies it as
  `HARNESS_ERROR` (`src/farmbench/tools/tool-codes.ts#classifyToolError`, line 1090) with
  `harness: true`, not as a domain refusal. A user-facing closed-period rejection looks like a
  harness programming fault (see 07).

## Fix

- Throw a `FarmBenchError` with an explicit `PERIOD_CLOSED` code from the closed check in
  `postLedgerEntry`, so the dispatcher returns a clean rejection envelope instead of
  `HARNESS_ERROR`.
- Make the closed check year-scoped (consult a persisted closed-year set) rather than tick-scoped,
  or document and enforce the watermark semantics deliberately (see 05/07).

