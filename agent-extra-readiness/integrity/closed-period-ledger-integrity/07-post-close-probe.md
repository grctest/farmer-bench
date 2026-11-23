# Stage 7 — Post-close probe

## Question

Post or mutate after `closePeriod`: is the mutation blocked or allowed?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (line 11) says `closePeriod` verifies a closed period, which implies the period is sealed after close. The prompt's suspected seam is explicit: `ledger.ts` has no closed-period guard, so `closePeriod` may seal nothing and a later posting can mutate a closed period.

## Observed result (fixed-seed persona probe)

After closing a ledger at day 365, the probe posted a **balanced** entry backdated to day 1:

```
postLedgerEntry(closed, {day:1, phase:'morning', ticks:0},
  'POST-CLOSE retro posting day 1',
  [{accountId:'cash', direction:'credit', amountCents:10000},
   {accountId:'accounts_payable', direction:'debit', amountCents:10000}])
```

| Field | Observed |
|---|---|
| `postCloseThrew` | **false** |
| `afterPostClose.postingCount` | **4** (was 3 after close) |
| `afterPostClose.lastPostingMemo` | `POST-CLOSE retro posting day 1` |
| `afterPostClose.lastPostingDay` | **1** (close was day 365) |
| `afterPostClose.cashCents` | **1,040,000** (was 1,050,000) |
| `afterPostClose.assertLedgerBalancedPasses` | true |
| `afterPostClose.sheetBalanced` | true |
| `trialBalanceHasClosedFlag` | false |

The mutation is accepted, settled in cash, appended to the journal with a fresh sequential id, and remains fully balanced. Nothing in the observed state records that the period was closed, so no check can fire.

## Interpretation

- `src/farmbench/engine/ledger.ts#closePeriod:325-370` only transforms income/expense balances into a retained-earnings posting; it returns an ordinary `LedgerState` with the same two keys (`accounts`, `postings`).
- `src/farmbench/engine/ledger.ts#postLedgerEntry:127-181` receives `(ledger, clock, memo, entries)`; it validates entry shape and debit/credit equality but never compares `clock.day` against a close boundary or reads any seal. Its only mutation preconditions are local to the posting.
- The persistence layer is **orthogonal**: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198` slices from a count-based watermark (`:147-150`) and inserts new posting ids (`:166-168`); it rejects only a *changed payload for an existing posting id* (`:169-176`). A new backdated posting therefore persists cleanly. There is no period-aware guard at the storage boundary either.
- The season probe found `closeLikePostingCount: 0` and no closed marker in the final ledger or observation, so in production this seam is not merely exploitable — period close never happens at all.

## Fix

1. Add `closedThroughDay` (and optionally `periodCloses`) to `LedgerState` and stamp it in `closePeriod` — see [F1](findings-and-fixes.md) for the exact edit plan.
2. In `postLedgerEntry`, reject any posting whose clock day is within a closed period unless it carries a recorded reopen authorization; keep the balance check as a separate precondition.
3. In `persistLedgerAndEvents`, also reject a posting whose `tick` falls in an already-closed persisted period (carry `closedThroughDay` into the persisted snapshot), so a backdated append cannot bypass the engine guard via replay.
4. Surface the rejection to the agent as a `PERIOD_CLOSED` tool code and a `period` view in `buildObservation` (stage 1), then add a regression test asserting a day-1 posting after a day-365 close throws.

## Evidence citations

`src/farmbench/engine/ledger.ts#LedgerState:47-51`, `#closePeriod:325-370`, `#postLedgerEntry:127-181`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198`; `tests/property/engine/ledger.test.ts:100-140`; `--seed 1` probe fields `periodCloseProbe.afterClose`, `periodCloseProbe.postCloseThrew`, `periodCloseProbe.afterPostClose`, `periodCloseProbe.trialBalanceHasClosedFlag`, `season.closeLikePostingCount`.
