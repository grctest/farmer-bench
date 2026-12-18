# Stage 7 — Post-close probe

**Question.** After `closePeriod`, is a mutation blocked or allowed?

**Verdict.** Both, depending on the tick. A posting at the closing tick (or earlier) is rejected. A posting at the next tick is accepted, and the returned ledger no longer carries the seal. The per-year marker remains and blocks a second close through the tool, but no posting path honors it. Findings: **F1** (High), **F2** (High), **F4** (Medium).

## Probe design (static)

Close at tick T, then:

| Probe | Expected by the docs | Observed statically |
|---|---|---|
| A. post at tick T | rejected | rejected — `TypeError` (ledger.ts:161–168); `tests/unit/engine/ledger.test.ts`:57–66 |
| B. post at tick T+1 | rejected ("frozen") | **accepted**; `closed`/`closedAtTick` dropped (ledger.ts:259–263); `tests/unit/engine/period-close-watermark.test.ts`:37–44 asserts the reopening |
| C. call a posting tool in the same phase after `close_period` | clean rejection | handler throws `TypeError` → `HARNESS_ERROR` → harness fault (F2) |
| D. call `close_period` again after B | rejected | `ALREADY_CLOSED` from the marker (finance-tax.ts:397–403); `period-close-watermark.test.ts`:64–67 |
| E. call `closePeriod` helper again after B | not reachable from a tool | watermark moves to the new tick, no posting if P&L is zero (ledger.ts:636–638); `period-close-watermark.test.ts`:46–50 |

## What the code does

- **Watermark check.** `postLedgerEntry` rejects only when `ledger.closed === true` and (`closedAtTick === undefined` or `clock.ticks <= closedAtTick`) (ledger.ts:161–168).
- **Seal dropped.** On success the returned state is `{ accounts, postings, nextPostingSequence }` (ledger.ts:259–263). `closed` and `closedAtTick` are not copied, so the next posting opens the ledger for all later ticks and the stored record of the seal is gone.
- **Marker not consulted.** `period_closed:<year>` is read only by the `close_period` tool (finance-tax.ts:391, 397) and the `get_balance_sheet` display (finance-tax.ts:450–454). No engine pass, effect, or tool checks it before mutating.
- **Divergent status surfaces.** Immediately after B, `get_balance_sheet` computes:
  - `closed: closedPeriods.includes(clock.yearIndex)` → **true** (marker),
  - `closedAtTick: state.ledger.closedAtTick ?? null` → **null** (watermark dropped),
  - `postable: ledger.closed !== true || …` → **true** (finance-tax.ts:461–472).
  The dashboard's `ledgerDeskView` reports `closed: ledger.closed === true` → **false** (`src/_elysia/app/src/sessions/observation.ts`:1778), and the run detail does the same (`runs.ts`:778).
- **Trial balance.** After B it includes the new posting; it has no notion of "period closed" and cannot disagree with the journal, only with the marker.
- **Same-phase tool call.** The phase/tick does not advance between tool calls in one phase, so a posting tool invoked after `close_period` in the same phase hits probe A inside the handler. The dispatcher classifies the `TypeError` as a harness fault (F2).

## What works

- The same-tick guard is real and is checked before the once-key short-circuit (ledger.ts:157–174), so a replay cannot slip through.
- The marker prevents the close tool from running twice for a year.
- The ledger arithmetic remains balanced after the reopening; `assertLedgerBalanced` passes and the trial balance reconciles.

## What is broken or missing

- **F1 (High):** the closed period is mutable at the next tick and the seal is erased by that mutation.
- **F2 (High):** a same-phase post-close call is an attempt-invalidating harness error rather than a retriable rejection. `PERIOD_CLOSED` is already a registered tool result code (tool-codes.ts:558) but no tool returns it.
- **F4 (Medium):** marker, watermark and dashboard disagree; no invariant ties them. `assertLedger` (invariants.ts:1233–1271) does not look at `closed`/`closedAtTick` or at `period_closed:` markers.
- **F6 (Medium):** after B the year can never be closed again through the tool, and there is no reopen.

## How to fix

- **F1:** preserve the seal across postings and add an explicit reopen transition, or keep a per-year closed-period list checked by `postLedgerEntry` (see stage 5).
- **F2:** throw `FarmBenchError('PERIOD_CLOSED', …)` from the closed check (ledger.ts:165) so `classifyToolError` yields a `rejected` status instead of a harness fault, or catch and remap in `invokeToolCore` (dispatcher.ts:1555).
- **F4:** make one projection authoritative and add an invariant in `assertLedger` that marker, watermark and `postable` agree; have the dashboard use the same projection.
- **F6:** gate the close to year end or add `reopen_period`.

## Evidence used

- source-verified: ledger.ts:150–266, 609–657; finance-tax.ts:379–477; observe.ts (trial balance consumers); `src/_elysia/app/src/sessions/observation.ts`:1755–1784; `runs.ts`:760–783; invariants.ts:1233–1271.
- static-chain: `close_period` → `closePeriod` → `postLedgerEntry`; later posting → `postLedgerEntry` → seal dropped; same-phase tool → `postLedgerEntry` → `TypeError` → `HARNESS_ERROR`.
- committed-artifact: `tests/unit/engine/period-close-watermark.test.ts`:1, 24–50, 53–79; `tests/unit/engine/ledger.test.ts`:57–66.
- No runtime probe was executed (operator brief: no tests).
