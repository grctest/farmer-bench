# Findings and fixes - closed-period ledger integrity (re-run)

Fresh audit of current source. Ranked Critical/High/Medium/Low. Evidence class: source-verified
(file:line) unless noted. No runtime probe was authorized by the re-run rules.

Summary: Critical 0, High 1, Medium 0, Low 4.

---

## LED-01 - `close_period` reopens the ledger immediately, so a closed period is mutable

- **Severity:** High
- **File/symbol:** `src/farmbench/tools/registry/finance-tax.ts#close_period`;
  `src/farmbench/engine/ledger.ts#closePeriod`, `#postLedgerEntry`
- **Live-caller chain:** `close_period` invoke (`finance-tax.ts:380-430`) -> `closePeriod`
  (`:392`) -> `postLedgerEntry` (closing entries). The only live caller of `closePeriod` in
  `src/farmbench` is this tool. Later postings from Night settlement and every finance tool call
  `postLedgerEntry` with the returned ledger.
- **Why:** `closePeriod` returns `closed: true` with `closedAtTick` (`ledger.ts:545-600`), and
  `postLedgerEntry` rejects a closed ledger (`:160-164`). But the tool stores
  `{ ...ledger, closed: false }` (`finance-tax.ts:397`, persisted `:399-401`), so the close
  seals nothing; the `period_closed:<year>` marker only prevents a second close
  (`:383-390`, `:402-405`). This contradicts `lat.md/finance.md:15` ("Closing a period freezes
  further postings") and strands post-close income/expense outside retained earnings forever.
- **Exact fix:** keep a watermark instead of resetting the boolean. For example, have
  `postLedgerEntry` reject when `ledger.closedAtTick !== undefined && clock.ticks <= ledger.closedAtTick`,
  have `closePeriod` record the watermark without preventing a later period, and stop clearing
  `closed` in `close_period`. If the soft close is intended, return the sealed ledger in state
  and start the next period on a fresh ledger carrying balances forward - and update
  `lat.md/finance.md` to remove the freeze guarantee.
- **Positive regression scenario:** a dispatcher test calls `close_period`, then a posting tool
  at the same tick; the post is rejected (or lands in a new open period with a tick above the
  watermark). A `postLedgerEntry` stamped at the closed tick throws.
- **Negative regression scenario:** a posting at a later tick succeeds, Night settlement
  continues, and `tests/unit/engine/ledger.test.ts:57-66` stays green.

---

## LED-02 - `get_balance_sheet` reports `closed: false` after a successful close

- **Severity:** Low
- **File/symbol:** `src/farmbench/tools/registry/finance-tax.ts#get_balance_sheet`
- **Why:** `periodStatus.closed` is `state.ledger.closed === true` (`finance-tax.ts:450-455`),
  always false after `close_period` because of LED-01. The agent sees `closed: false` next to a
  non-empty `closedPeriods` and a `close_period` response that only carried `closedAtTick`.
- **Exact fix:** report the close from the persisted marker or watermark
  (`closedPeriods.includes(yearIndex)` / `closedAtTick !== undefined`), and include
  `closed: true` in the `close_period` response.
- **Positive regression scenario:** after `close_period`, `periodStatus.closed` is true for that
  year and the response contains `closed: true`.
- **Negative regression scenario:** before any close both report false/empty and the trial
  balance is unchanged.

---

## LED-03 - Duplicate once-key short-circuits before the closed check

- **Severity:** Low
- **File/symbol:** `src/farmbench/engine/ledger.ts#postLedgerEntry`
- **Why:** the `onceKey` check (`ledger.ts:154-159`) returns before the `ledger.closed`
  rejection (`:160-164`). A repeated once-keyed call against a closed ledger returns the closed
  ledger as success, so callers cannot distinguish "already posted" from "posted now", and the
  closed invariant is not uniformly enforced.
- **Exact fix:** move the closed check before the `onceKey` check, or return a typed
  `{ ledger, posted: false }` so callers see the no-op.
- **Positive regression scenario:** a second once-keyed post against a closed ledger throws the
  period-closed error.
- **Negative regression scenario:** a second once-keyed post against an open ledger is still a
  no-op with no duplicate posting.

---

## LED-04 - `closePeriod` can seal an unbalanced ledger without checking

- **Severity:** Low
- **File/symbol:** `src/farmbench/engine/ledger.ts#closePeriod`
- **Why:** with no income/expense balances it returns `{ ...ledger, closed: true, closedAtTick }`
  (`ledger.ts:580-582`) without `assertLedgerBalanced`. A corrupt incoming ledger would be
  sealed as-is; the posting path does assert.
- **Exact fix:** call `assertLedgerBalanced(ledger)` at the start of `closePeriod` (or before the
  no-entry return).
- **Positive regression scenario:** closing a deliberately unbalanced ledger throws.
- **Negative regression scenario:** closing a balanced ledger produces the same posting and
  watermark.

---

## LED-05 - No test covers the tool-level post-close path

- **Severity:** Low
- **Evidence class:** committed-artifact
- **File/symbol:** `tests/unit/engine/ledger.test.ts:57-66`;
  `tests/property/engine/ledger.test.ts:100-140`;
  `src/farmbench/tools/registry/finance-tax.ts#close_period`
- **Why:** the tests exercise `closePeriod` + `postLedgerEntry` directly, where the seal holds.
  Nothing tests the `close_period` tool, so the `closed: false` reset (LED-01) is invisible to
  the suite.
- **Exact fix:** add a dispatcher-level test: open a session, invoke `close_period`, then a
  ledger-posting tool, and assert the intended outcome from LED-01.
- **Positive regression scenario:** the test fails on current code because the post-close
  posting is accepted.
- **Negative regression scenario:** the existing ledger unit/property tests remain green.

---

## Confirmed good (not re-reported)

- `postLedgerEntry` validates entries and asserts balance on every accepted posting
  (`ledger.ts:146-256`, `604-623`).
- `assertLedgerBalanced` has live callers: `ledger.ts:255`, `invariants.ts:1138`,
  `scripted.ts:1380`, plus public exports.
- `trialBalanceCents` feeds the agent-visible `close_period` and `get_balance_sheet` payloads
  (`finance-tax.ts:428`, `455`).
- Period close moves P&L into retained earnings without touching cash
  (`tests/property/engine/ledger.test.ts:100-140`).
