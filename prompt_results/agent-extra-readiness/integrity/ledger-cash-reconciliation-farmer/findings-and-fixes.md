# Findings and fixes — ledger-cash reconciliation

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed, historical. No runtime probe was run.

Counts: Critical 0, High 0, Medium 0, Low 2.

---

## F-LC-01 — Receivables are not reconciled to deferred-pay contracts

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/state/invariants.ts#assertLedger`
  (`1129-1167`); `src/farmbench/engine/marketing-contracts.ts:1233-1432`;
  `src/farmbench/engine/finance/transfers-night.ts:256`.
- **Live-caller chain:** `assertStateInvariants` → `assertLedger` →
  `accountBalanceCents(ledger,'cash')` and `'term_loan'` only. Deferred-pay sale
  posts `receivables` (`marketing-contracts.ts:1233`) and settlement moves it to
  cash (`825-888`).
- **Why:** cash equality holds trivially while a receivable exists because cash
  is untouched. If a contract's `receivableCents` and the `receivables` account
  drift (double settle, missed settle, manual posting), the hub does not notice;
  only cash would later disagree if settlement posts cash.
- **Exact fix:** in `assertLedger`, add
  `accountBalanceCents(state.ledger,'receivables') === sum(open contracts'
  receivableCents)` (plus any non-contract receivable sources such as
  livestock processing receivables, `market-system.ts:1032`), or introduce a
  dedicated `assertReceivablesReconciled` called by the hub with an explicit
  allow-list of receivable writers.
- **Positive regression:** a deferred-pay contract with `receivableCents = 500`
  and no other receivable → ledger `receivables` must be 500; a mismatch throws
  `receivables ledger must equal open contract receivables`.
- **Negative regression:** after settlement (`receivableCents = 0`, cash
  credited), the check passes and cash still equals the ledger.

---

## F-LC-02 — Posting primitive does not assert the `finance.cashCents` mirror

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/ledger.ts#postLedgerEntry`
  (`147-257`); `src/farmbench/runner/dispatcher.ts:1518-1535`.
- **Live-caller chain:** handler → `postLedgerEntry` → returns new ledger;
  handler must separately set `finance.cashCents`; dispatcher then runs the hub.
- **Why:** `postLedgerEntry` checks entry validity, balance and account
  safe-integer totals, but not that `finance.cashCents` was updated to match.
  A handler that forgets the mirror produces a valid ledger and a stale finance
  cash field; the whole tool is then rejected at the dispatcher with
  `INVARIANT_VIOLATION` instead of a targeted error at the posting site.
- **Exact fix:** add a helper `postCashLedgerEntry(state, ...)` that returns
  `{ ledger, finance: { ...finance, cashCents: accountBalanceCents(ledger,'cash') } }`,
  or assert at the call site with a message naming the handler.
- **Positive regression:** a handler that posts cash but forgets the mirror is
  rejected before commit with a message naming the handler.
- **Negative regression:** a handler that mirrors cash passes and commits.
