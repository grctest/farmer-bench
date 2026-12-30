# 05 — Period close

**Stage question:** trace `closePeriod`; does it seal the period against later mutations?

## Design intent (doc-verified)

- `lat.md/finance.md#Ledger`: "Closing a period freezes further postings."
- `lat.md/tool-catalog.md`: `close_period` posts the period-close entries once per year through
  `closePeriod` and keeps the ledger postable thereafter via an application marker.
- `lat.md/finance-night.md#Transfers and compliance` does **not** name period close as a Night
  pass.

## What works (source-verified + runtime-probed)

`src/farmbench/engine/ledger.ts#closePeriod` (line 609):

1. `assertLedgerBalanced(ledger)` before mutating.
2. Builds contra entries for every non-zero income/expense balance and posts the net to
   `retained_earnings` (or returns `{ ...ledger, closed: true, closedAtTick }` if already clean).
3. Sets `closed: true` and `closedAtTick: clock.ticks`.

`close_period` tool (`src/farmbench/tools/registry/finance-tax.ts:382`):

- refuses a second close in the same year via the `period_closed:<year>` marker **or** a live
  watermark (`ALREADY_CLOSED`);
- appends the `period_closed:<year>` marker to `programsState.applications` and a
  `PERIOD_CLOSED` notice;
- returns the trial balance and balance sheet.

Probe: first close returned `OK`, set `closed: true`, `closedAtTick: 0`, marker present, and
income/expense cleared; second close returned `ALREADY_CLOSED`; at the same tick
`get_balance_sheet.periodStatus` was `{ closed: true, closedAtTick: 0, postable: false }`.

## What is broken or missing

1. **The seal is not persisted across a later-tick posting.** `postLedgerEntry` builds
   `const next: LedgerState = { accounts, postings, nextPostingSequence }` (lines 259–263) and
   **drops `closed` and `closedAtTick`**. Direct probe: closing a ledger with
   `closed: true, closedAtTick: 0`, then posting at tick 4 returns a ledger whose keys are
   `["accounts","nextPostingSequence","postings"]` — both seal fields are `null`. The "closed
   period" is therefore mutable and leaves no trace that it was ever closed.
2. **The close is a tick watermark, not a year seal.** `closePeriod` records `closedAtTick`; the
   check in `postLedgerEntry` rejects only `clock.ticks <= closedAtTick`. Any later tick reopens
   posting for the same crop year even though `period_closed:<year>` remains in `programsState`.
3. **No live engine caller closes a period.** `closePeriod` has exactly one live caller: the
   `close_period` tool. No Night pass, no year-rollover code, and no scheduler calls it. The
   prompt's "let the night path post and close periods" is not how the engine works; the agent
   must close manually, and only in `M/A/E` phases.
4. **Closing mid-phase wedges the session (critical).** After `close_period`, the next
   `end_phase` runs the phase-end tick at the same `clock.ticks`; live subsystems post during that
   tick (e.g. `livestock.ts:517` bedding) and hit the closed watermark. The `TypeError` escapes
   `invokeTool` uncaught (`dispatcher.ts:1722` calls `advanceInteractivePhase` outside the
   try/catch), the clock stays at tick 0, and every subsequent `end_phase` throws again. Probe
   reproduced on day 1 morning and day 365 evening.
5. **Same-tick refusal is classified as `HARNESS_ERROR`** (`harness: true`), not a domain
   refusal (see 07).

## Fix

- In `postLedgerEntry` (`ledger.ts:259`), preserve the seal:
  `...(ledger.closed === true ? { closed: true, ...(ledger.closedAtTick !== undefined ? { closedAtTick: ledger.closedAtTick } : {}) } : {})`,
  or better, replace the transient boolean with a persisted `closedYears: number[]` on
  `LedgerState`.
- In `postLedgerEntry`, reject any posting whose `clock.yearIndex` is in `closedYears` (year
  immutability) rather than only tick-watermark equal.
- Move the marker read/write into `LedgerState` (single authority) so `get_balance_sheet`,
  `postLedgerEntry`, and `stateProbeAudit` agree.
- Make `close_period` safe to invoke: either allow it only after the last tick of day 365 (and
  run it automatically on year rollover), or let the in-progress tick complete before the
  watermark takes effect. Never let a user-facing close wedge `end_phase`.
- Fix the root cause of the crash: either exempt same-tick tick-pass postings until the phase
  transition completes, or have `close_period` advance/commit the tick atomically.
- If manual close stays, return `PERIOD_CLOSED` as a domain code (see F4).

