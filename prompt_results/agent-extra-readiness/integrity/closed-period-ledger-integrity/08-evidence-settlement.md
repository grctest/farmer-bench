# Stage 8 — Evidence and settlement

**Question.** Does a fixed-seed `--seed 1` year plus `tests/unit/engine/ledger.test.ts` show balance and immutability holding in cash and state, or is the guarantee cosmetic?

**Verdict.** Balance is well evidenced. Immutability is not: the committed watermark test asserts that a closed period can be posted to at the next tick, and the named unit file only checks rejection at the same tick. No season was run for this audit (operator brief), so this is a static reading of the harness.

## Evidence labels

- **source-verified** = read in this checkout.
- **static-chain** = traced through live callers.
- **committed-artifact** = a checked-in test read, not executed.
- **runtime-probed** = none. The operator brief forbids tests, benchmarks and season simulations, and no `--seed 1` probe was executed.

## What the named artifacts contain

### `tests/unit/engine/ledger.test.ts` (103 lines, 4 tests)

| Test | Lines | What it proves |
|---|---|---|
| starts zeroed | 18–24 | chart exists, balance holds on the empty ledger |
| posts balanced entries and computes income | 26–55 | account balances, P&L, monotonic `POST-` ids, `assertLedgerBalanced` |
| rejects postings after a period is closed | 57–66 | a posting at the **same** clock as the close throws `/period closed/` |
| rejects unbalanced/unknown/repeated/non-positive entries | 68–94 | the four entry-shape rejections |

It does **not** test a posting at a later tick, a second close, the marker, or the seal surviving a posting. The close test uses `const clock = initialClock()` for both close and posting, so it exercises only the `clock.ticks <= closedAtTick` branch.

### `tests/property/engine/ledger.test.ts` (208 lines, 3 properties)

- every accepted posting stream balances and reconciles (68–98): random streams, `assertLedgerBalanced`, balance-sheet identity and trial-balance identity;
- period close clears income and expense into retained earnings (100–140): `profitAndLossCents(closed) === 0`, retained earnings increases by the prior P&L, cash is unchanged, the sheet reconciles;
- cash-flow windows reconcile (142–194).

There is no property about post-close mutation. The close property asserts the bookkeeping outcome, not the seal.

### `tests/unit/engine/period-close-watermark.test.ts` (80 lines) — the decisive artifact

- Header (line 1): "Period close is a per-year record plus a tick watermark, not a permanent lock."
- Lines 24–44: postings at the closed tick are rejected, **and a posting at `laterClock` is accepted** (`reopened`), with cash 1,500.
- Lines 46–50: a second direct `closePeriod` moves the watermark to 44.
- Lines 53–79: the tool persists `closed`/`closedAtTick`; a second tool call is `ALREADY_CLOSED`; `get_balance_sheet` reports `closed: true, postable: false` before any later posting (the post-reopen status is not asserted).

`lat.md/tests/unit-engine.md`:4385 summarizes exactly this behaviour ("allows the next period").

## What a fixed-seed season would add, and why it is not enough

A completed 365-day attempt would necessarily cross the full invariant hub 365 times, so it would prove that every posting made during that season balanced. It would **not** prove closed-period immutability, because the season loop never closes a period automatically (no Night close pass, no year-boundary close), and the only close is an optional agent tool. Unless the agent closes and then attempts a post-close mutation at a later tick, the probe never occurs. The committed watermark test already shows what happens when it does: the mutation is accepted.

## What works

- Cash and ledger arithmetic: `postLedgerEntry` self-checks, the hub reconciles cash to `finance.cashCents`, and both the unit and property tests exercise the balanced path.
- The close itself is balanced and cash-neutral (property test lines 128–135).

## What is missing

- A test asserting that no posting at tick > `closedAtTick` is accepted without an explicit reopen.
- A test that the `period_closed:<year>` marker and `ledger.closedAtTick` cannot disagree (F4).
- A dispatcher-level test that a tool posting after a close in the same phase returns a retriable code rather than `HARNESS_ERROR` (F2).
- A test that `file_tax_return` after `close_period` sees unchanged ordinary income (F3).
- Any committed full-year ledger trace.

### F7 (Low) — persisted close fields are not shape-validated

`src/farmbench/persistence/persisted-json.ts#parsePersistedState` (persisted-json.ts:113–114) requires `state.ledger` to be an object and `postings` to be an array, but never checks `closed` or `closedAtTick`; `assertLedger` (invariants.ts:1233–1271) does not check them either. `postLedgerEntry` then compares `clock.ticks <= ledger.closedAtTick` (ledger.ts:161–168): a non-numeric watermark coerces to `NaN` and the seal is silently bypassed, while `closed: true` with no watermark rejects every posting. Snapshot hashes catch tampering, but the shape parser and the hub should still fail closed. Fix: validate `closed` as boolean and `closedAtTick` as a non-negative safe integer in `parsePersistedState` and in `assertLedger`, plus the consistency rule from F4.

## How to fix

Add the tests above next to `tests/unit/engine/period-close-watermark.test.ts`, after the stage-5 fixes. A minimal season-level probe would close at an evening tick, advance one phase, attempt a posting through the dispatcher, and assert both the rejection code and the unchanged trial balance.

## Evidence used

- committed-artifact: `tests/unit/engine/ledger.test.ts`:18–94; `tests/property/engine/ledger.test.ts`:68–194; `tests/unit/engine/period-close-watermark.test.ts`:1–79; `lat.md/tests/unit-engine.md`:4385.
- source-verified: ledger.ts:150–266, 609–657; invariants.ts:1233–1271.
- No runtime probe was executed.
