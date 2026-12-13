# Stages 1-2 - Orientation and posting

Lens: does the agent see accounts, trial balance and a closed-period marker, and does
`postLedgerEntry` validate balance before mutating state?

## Stage 1 - Orientation

**What the agent sees.**

- `get_balance_sheet` (`src/farmbench/tools/registry/finance-tax.ts:436-460`) returns the
  balance-sheet reconciliation, the per-account `trialBalance`, and a `periodStatus` with
  `yearIndex`, `closed` and `closedPeriods`.
- `get_credit_status` and `get_lender_status` report cash/debt/line and lender markers.
- `close_period`'s response includes `yearIndex`, `closedAtTick`, `trialBalance` and
  `balanceSheet` (`finance-tax.ts:419-430`).

**Gap.** `periodStatus.closed` is `state.ledger.closed === true` (`finance-tax.ts:450-455`),
which is always false after the tool closes because the tool resets it (LED-01). The agent sees
`closed: false` beside a non-empty `closedPeriods` list - contradictory status (LED-02).

## Stage 2 - Posting

**What the code does.** `src/farmbench/engine/ledger.ts#postLedgerEntry` (`ledger.ts:146-256`):

1. `onceKey` short-circuit if the key is already in the journal (`:154-159`).
2. Reject if `ledger.closed === true` (`:160-164`).
3. `validateEntries` - at least two entries, known and unique accounts, positive safe-integer
   amounts (`:604-623`).
4. Build a monotonic `POST-` sequence id, append the posting with copied entries (`:196-252`).
5. `assertLedgerBalanced(next)` before returning (`:255`).

**Live callers.** Every engine and tool posting path (Night settlement, sales, lender fees,
tax, wages, ...) goes through it; `assertLedgerBalanced` is also called by the invariant hub
(`engine/state/invariants.ts:1138`) on every validated tick.

**Gap (LED-03).** The `onceKey` check precedes the closed check, so a repeated once-keyed call
on a closed ledger returns successfully instead of rejecting.

**Verdict.** Works for double-entry: no path constructs a persisted ledger without
`postLedgerEntry` (grep of `postings: [` finds only the ledger module, the opening state and
non-ledger product lists).
