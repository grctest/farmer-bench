# Stage 5 - Payoff and release

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Trace

- `pay_off_lien` (`finance-credit.ts` 21.92): requires an existing pledge; if a payoff
  marker exists returns `{payoffCents: 0, alreadyPaid: true}`; otherwise pays
  `accountBalanceCents(ledger,'operating_loan')` principal from cash (cash-gated with
  `INSUFFICIENT_FUNDS`) and writes `lender_payoff:<id>` through `recordLienPayoff`.
- `release_lien` (21.9): requires a pledge (`NOT_PLEDGED`), then a payoff
  (`PAYOFF_REQUIRED` with `pay_off_lien`), then writes `lien_release:<id>` through
  `recordLienRelease`.
- `recordLienRelease` itself throws if unpledged or unpaid; the tool maps that to codes.

## Idempotency

Both markers are written once; a second release returns the existing marker copy
(`recordLienRelease`) and the tool posts a notice each call with a sequence-suffixed id
(`uniqueNoticeId`), so notices stay unique. A second payoff is a no-op with zero cash.

## Sale without payoff

At guarded outlets the sale is refused before cash/inventory moves. At the unguarded
outlets (stage 4) the sale proceeds, so "without payoff posts nothing" does not hold
everywhere.

## Loan binding

The pledge does not persist which loan it secures; payoff always targets the operating line
(same finding as the collateral audit, LIEN-07). A receipted lot pledged against a term loan
can be released after the operating line is paid.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Payoff writes one artifact | `finance-credit.ts#pay_off_lien`; `lender.ts#recordLienPayoff` | source-verified |
| Release is payoff-gated | `lender.ts#recordLienRelease`; `release_lien` | source-verified |
| Release is idempotent | `#recordLienRelease` | source-verified |
| Payoff target is the operating line | `pay_off_lien` | source-verified |

## Verdict

Partially functional: payoff/release are correctly gated and idempotent, but the binding to the secured loan is absent and the guard is not universal.
