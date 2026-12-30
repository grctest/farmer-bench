# 10 — Settlement, ledger and NAV

## Scope

Verify `postLedgerEntry` posts the 20,000¢ debit exactly once into
`professional_fees`, cash and NAV reflect it at the same tick, any accrual is
consistent, `scoreFarmRun` accounts for it, and persistence/settlement remain
single-path across a tick and the year boundary.

## Evidence matrix

| Gate | Source | Outcome | Check | Evidence |
|---|---|---|---|---|
| Journal entry | `requestConsultation` | debit `professional_fees` 20,000 / credit `cash` 20,000 (balanced) | `postLedgerEntry` validates and throws on imbalance | pass | source-verified |
| Same-tick cash | `finance.cashCents = accountBalanceCents(ledger, 'cash')` | cash drops 20,000 at the end of `requestConsultation` | pass | source-verified |
| Same-tick NAV | `collectRawSums` uses `state.finance.cashCents`; `computeNav` sums it | NAV drops 20,000 | pass | source-verified |
| Expense statement | `CHART_OF_ACCOUNTS` has `professional_fees` type `expense` | P&L/balance sheet reflect the expense | pass | source-verified |
| Scored | `scoreFarmRun` → `computeNav` opening/terminal; profit = terminal − opening | fee reduces profit by 20,000 | pass | source-verified |
| Exactly once | one `postLedgerEntry` call site for a booking; cancel has one | re-request is a new process; no second settlement in Night | pass | source-verified |
| Night settle | `advanceConsultationNight` does no ledger posting | no duplicate charge on resolution | pass | source-verified |
| Cancel refund | `postLedgerEntry` reverse once; record removed | no double refund | pass | source-verified |
| Persistence | `ledger` postings and consultation record persisted in state | survives `runTick`; `assertLedgerBalanced` in invariants | pass | source-verified |
| Year boundary | records retained; `requestedYearIndex` filters the year budget | old records remain but are not carried budget | pass | source-verified |
| Accrual | none for accountant; `professional_fees` is paid at booking | no accounts_payable | pass | source-verified |

## Detail

The booking entry is one balanced posting:

```
debit   professional_fees  20_000
credit  cash               20_000
```

`postLedgerEntry` validates the chart of accounts, requires debits == credits,
and appends a monotonic `POST-` id; `finance.cashCents` is then set to
`accountBalanceCents(ledger, 'cash')`. Because `computeNav`/`collectRawSums`
uses `state.finance.cashCents` as the cash bucket, NAV falls by exactly
20,000¢ on the same tick. The fee is also an expense account, so the P&L and
retained earnings reflect it. `scoreFarmRun` compares opening and terminal
`computeNav`, so the fee is included in `profitCents`.

Night resolution does not post a second fee or any accrual. Cancellation posts
either the exact reversal (before arrival) or a reclassification to `losses`
(after arrival, no cash returned); the record is removed, so a second cancel
returns `NOT_FOUND`. `assertStateInvariants` runs the ledger balance check
through the hub on every validated tick.

## Status

**Fully functional** (source-verified; not runtime-probed).

## Findings

- ACC-01/02 are adjacent tax-settlement defects but do not double-post the
  consultation fee.
