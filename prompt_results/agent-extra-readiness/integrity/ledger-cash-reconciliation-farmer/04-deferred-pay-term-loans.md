# 04 — Deferred pay and term loans

## Question

Do deferred pay and term loans post through the ledger and remain reconciled
until their Night settle point?

## Verdict

**Pass.** The operating line posts an immediate balanced `cash`/`operating_loan`
entry; the approved equipment term loan schedules a disbursement and the Night
lending pass issues it as a balanced `cash`/`term_loan` posting. Every step
kept `finance.cashCents === accountBalanceCents(ledger,'cash')`.

## Source trace

- Operating line: `borrow_operating_line`
  (`src/farmbench/tools/registry/finance.ts:377`) posts the draw and a matching
  liability through `postLedgerEntry`.
- Term loan request: `request_credit`
  (`src/farmbench/tools/registry/finance-credit.ts:239`) approves, records the
  mandatory down payment, and schedules a `credit_disbursement` item with a
  processing lag (`lagDays`); it does not post the loan principal yet.
- Night issue: `interestAccrualNight`
  (`src/farmbench/engine/finance/lending-night.ts:113`) calls
  `settleDueCreditDisbursements` (`src/farmbench/engine/finance.ts:1007`), which
  calls `issueTermLoan` (`finance.ts:483`) when the disbursement day arrives.
- Invariants: `assertLedger` (`invariants.ts:1310`) checks ledger cash equal to
  `finance.cashCents`, `term_loan` equal to the sum of `finance.termLoans`, and
  the operating-line ledger equal to `finance.debtCents`.

## Runtime probe evidence (`--seed 1`)

From `probes/probe-ledger-cash.seed1.out` → `deferredPayAndTermLoans`:

| Step | Cash | Ledger cash | Operating loan | Term loan | Reconciled |
|---|---|---|---|---|---|
| Before borrow (day 6 morning) | 10,694,268 | 10,694,268 | 0 | 0 | true |
| `borrow_operating_line` 500,000c | 11,194,268 | 11,194,268 | 500,000 | 0 | true |
| `request_credit` equipment_term | 10,994,268 | 10,994,268 | 500,000 | 0 | true |
| After day-13 Night disbursement | 11,792,664 | 11,792,664 | 500,000 | 800,000 | true |

- `borrow_operating_line` returned `OK`; cash delta = 500,000c = operating-loan
  ledger delta.
- `request_credit` approved 800,000c of a 1,000,000c request at 1,200 bps,
  `disbursementDay: 13`, `requiredDownPaymentCents: 200000`,
  `downPaymentPostedCents: 200000`. The 20% down payment is posted to cash
  immediately, so cash is not unchanged on request; the tool's response reports
  this explicitly (`downPaymentPostedCents`).
- Term-loan posting `POST-000033` (`Term loan issued
  CREDIT-equipment_term-CRD-0-6-1`):
  - debit `cash` 800,000
  - credit `term_loan` 800,000
- `termLoanLedgerCents: 800000 === termLoansSumCents: 800000`.
- After the subsequent Night, `term_loan` accrued interest (800,263) while ledger
  cash remained reconciled; `finance.debtCents` tracked only the operating line
  plus accrued interest (500,240).

## What works

- Both products post balanced ledger entries and keep `finance.cashCents` derived
  from the posted ledger.
- The term loan's scheduled consolidation matches its ledger liability and the
  `finance.termLoans` array.
- The engine reports the down payment and disbursement day, so the agent can
  predict the cash movement.

## Gaps

- `cashUnchangedOnRequest` is false by design (20% equipment down payment) but
  the top-level response does not include `cashCents` after the down payment; the
  agent must call `get_finance` to confirm the new balance. See F-04.
- The pending disbursement is not shown in `get_observation.finance`; the agent
  must call `get_credit_status` or remember `disbursementDay` from the response.

## Evidence class

`runtime-probed`, `source-verified`, `doc-verified`.

