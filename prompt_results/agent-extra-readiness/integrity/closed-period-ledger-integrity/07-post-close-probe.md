# 07 — Post-close probe

**Stage question:** post or mutate after `closePeriod`; is the mutation blocked or allowed?

## What works (runtime-probed)

- **Same tick:** after `close_period`, calling `sell_machine` at the same tick was refused. The
  response was `ok: false`, `code: "HARNESS_ERROR"`, message
  `ledger period closed at tick 0 rejects further postings`, and state was unchanged
  (`postingsUnchanged: true`, `stillClosed: true`).
- **Direct helper:** `postLedgerEntry(closed, sameClock, ...)` throws `/period closed/`
  (`tests/unit/engine/period-close-watermark.test.ts`).
- `get_balance_sheet.periodStatus` immediately after close reports `closed: true`,
  `closedAtTick: 0`, `postable: false`.

## What is broken or missing

1. **`end_phase` crashes the session after any mid-phase close (critical).**
   Calling `end_phase` immediately after `close_period` threw an uncaught
   `TypeError: ledger period closed at tick 0 rejects further postings` originating from
   `src/farmbench/engine/livestock.ts:517` during the phase-end tick. The clock did not advance
   (`ticks: 0`, `phase: morning`) and a second `end_phase` threw identically: the run is permanently
   wedged. Reproduced at day 1 morning (tick 0) and day 365 evening (tick 1458).
   Root cause: `close_period` seals the *current* tick while the phase-end tick for that same tick
   has not yet run; `dispatcher.ts:1722` calls `advanceInteractivePhase` outside the try/catch, so
   the error escapes `invokeTool` entirely.
2. **A later-tick posting is allowed and silently erases the seal.** Replaying the closed state
   with the clock advanced one phase (`ticks: 1`) and calling `sell_machine` returned `OK`.
   Afterwards: `ledger.closed === undefined`, `ledger.closedAtTick === undefined`, while
   `periodStatus` still said `closed: true` (marker `period_closed:0`) with
   `closedAtTick: null` and `postable: true`. `stateProbeAudit`'s `post-close` row reported
   `{ ok: true, detail: 'ledger period is open' }`, i.e. it can no longer see that the period was
   ever closed. Direct helper replay confirmed `postLedgerEntry` drops both seal fields.
3. **A "closed" year re-opens its P&L.** After the later-tick postings, the trial balance again
   carried non-zero income (`crop_sales` 500 in the direct replay; 4 postings in the session
   replay) while `periodStatus.closed` remained `true`.
4. **Closed-period refusal is a harness error, not a domain rejection.** `HARNESS_ERROR` with
   `harness: true` is pushed into `session.harnessErrors` (`dispatcher.ts:1600`) and
   `classifyFailure` maps `harnessError: true` to `harness_error`
   (`src/farmbench/runner/failure-classification.ts:51`). An agent that probes a closed period
   pollutes attempt-level harness diagnostics, and the tool gave no actionable code (no
   `PERIOD_CLOSED`, no enabling tool).

## Fix

- Stop the crash at the root: either disallow `close_period` unless the current phase's tick pass
  has already run (e.g. only at the end of the last interactive phase / on year rollover), or let
  the closing tick finish before enforcing the watermark. Additionally wrap
  `advanceInteractivePhase` in try/catch in `dispatcher.ts` so a tick fault returns a rejected
  envelope instead of killing the session.
- Preserve the seal in `postLedgerEntry` and make the check year-scoped (F2/F3).
- Return a `PERIOD_CLOSED` domain code with the closing tick and enabling tool (`get_balance_sheet`)
  instead of throwing from a tool handler.

