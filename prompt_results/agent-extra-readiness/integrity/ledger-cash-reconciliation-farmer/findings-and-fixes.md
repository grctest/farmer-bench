# Findings and fixes — ledger-cash reconciliation

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed, historical. No runtime probe was run.

Counts: Critical 0, High 0, Medium 0, Low 3 (2 original + 1 enhancement-pass finding).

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
- **Re-verified:** still true at `invariants.ts:1129-1167` (source-verified).
  `assertLedger` checks global balance, cash equality, posting-id/sequence
  integrity and `term_loan` = sum of `termLoans` (`1158-1166`) only; no
  receivables reconciliation exists in the hub or in any per-domain invariant.
  Receivable writers re-confirmed: deferred-pay delivery `marketing-contracts.ts:1233`
  (settled to cash at `843-877`), grant receipts `finance/transfers-night.ts:256`,
  processing settlement `market-system.ts:1032`.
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
- **Improved fix:** keep the dedicated `assertReceivablesReconciled` idea, but
  derive the expected balance from an explicit writer allow-list instead of only
  open contracts. A contract-only check would regress the other writers that the
  original fix only hints at: grants (`transfers-night.ts:223-287`), processing
  (`market-system.ts:1000-1032`), plus any FSA or land-enterprise receivable.
  Enumerate writers with `grep "accountId: 'receivables'"` before landing. This
  collides with receivables-related findings in the FSA, livestock-processing and
  land-enterprise reports: the reconciliation owner must be defined once, or each
  report's local fix will add a different expected-balance formula.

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
- **Re-verified:** still true at `ledger.ts:147-257`; the function ends at
  `assertLedgerBalanced(next)` (`255`) and never reads `state.finance`. The
  dispatcher hub call remains at `dispatcher.ts:1518-1535`. Scope note:
  `applyEffects` already mirrors cash for `post` effects (`effects.ts:127-141`)
  and asserts the hub after each batch (`115`), so the gap is limited to direct
  `postLedgerEntry` callers.
- **Exact fix:** add a helper `postCashLedgerEntry(state, ...)` that returns
  `{ ledger, finance: { ...finance, cashCents: accountBalanceCents(ledger,'cash') } }`,
  or assert at the call site with a message naming the handler.
- **Positive regression:** a handler that posts cash but forgets the mirror is
  rejected before commit with a message naming the handler.
- **Negative regression:** a handler that mirrors cash passes and commits.

---

## New findings (enhancement pass)

## NEW-01 (Low) - `operating_loan`/`accrued_interest` and `finance.debtCents` are not reconciled

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/state/invariants.ts#assertLedger`
  (`1129-1167`); `src/farmbench/engine/finance.ts#borrowOperatingLine`
  (`273-311`), `#repayOperatingLine` (`319-364`), `#accrueInterest` (`366-410`),
  `#syncDebt` (`313-316`); consumers `src/farmbench/engine/credit.ts:153-155`,
  `src/farmbench/engine/scoring.ts:1528,1565`.
- **Live-caller chain:** tool handler → `borrow_operating_line` /
  `repay_operating_line` / `release_lien` → `finance.debtCents` and the
  `operating_loan`/`accrued_interest` ledger accounts; the hub's `assertLedger`
  reads neither.
- **Why:** the hub reconciles `term_loan` against `finance.termLoans`
  (`1158-1166`) but never reconciles `operating_loan` or `accrued_interest`
  against `finance.debtCents` - the counter that drives the credit-denial and
  bankruptcy gates. `accrueInterest` posts to `accrued_interest` and increments
  `debtCents` (`382-409`); borrow/repay move `operating_loan` and `debtCents`
  together (`304-310`, `357-362`); `release_lien` pays the full `operating_loan`
  balance and rewrites `debtCents` from it
  (`tools/registry/finance-credit.ts:990-1042`). A missed bookkeeping update
  keeps cash equality intact while the debt figure the gates read is wrong.
- **Exact fix:** extend `assertLedger` with one documented formula, e.g.
  `accountBalanceCents(ledger,'operating_loan') + accountBalanceCents(ledger,'accrued_interest') === state.finance.debtCents`,
  after confirming every `debtCents` writer against the ledger; or make
  `debtCents` a derived read of the liability accounts instead of a stored
  counter.
- **Positive regression:** post an operating-line draw but omit the `debtCents`
  update → the hub throws a debt-reconciliation error naming the account.
- **Negative regression:** draw, accrue interest, repay → the check passes and
  cash equality still holds.

---

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| F-LC-01 | Confirmed (`invariants.ts:1129-1167`); fix improved with the full receivable-writer allow-list and cross-report collision note |
| F-LC-02 | Confirmed (`ledger.ts:147-257`, `dispatcher.ts:1518-1535`); scope narrowed to direct `postLedgerEntry` callers |
| NEW-01 | New Low: `operating_loan`/`accrued_interest`/`debtCents` unreconciled |

Counts: confirmed 2, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 1. Fixed setup: seed 42, current ruleset, "standard diversified farm",
365 days; runtime not re-probed.
