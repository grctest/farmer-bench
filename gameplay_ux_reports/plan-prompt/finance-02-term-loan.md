# Term loan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-02-term-loan.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - credit requests, collateral, liens and refinancing exist as finance tools, but there is no loan card, amortisation table, collateral panel or covenant tracker, so the weight of the commitment is never presented.

## What the prompt asks for

- The term loan legible: principal, rate, term, payment schedule, fees, collateral.
- Pricing from prime plus standing, never a caller-supplied rate.
- Collateral and the lien gate concrete: what is pledged, what cannot be sold, what happens at default.
- Covenants and the day-306 check visible before they bite.
- Refinancing understandable, including costs and guards.
- Every cash movement exact and reconcilable.
- A term loan card, an amortisation table (scrollable and exportable), an offer dialog (principal, rate, APR, term, total interest, monthly payment, fees, collateral required, compare-with-line hint).
- A collateral panel with each pledged asset, lien state and "cannot sell until released".
- A covenant tracker, reputation panel and refinance dialog (old versus new schedule, fees, break-even month).
- An AI-cockpit trace of the underwriting decision, issue, payments and refinance.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Take a loan with an offer and schedule | partial | partial | no | `request_credit` raw form (`finance-credit.ts`); no offer dialog or schedule preview |
| Read-only terms from lender state | partial | partial | no | Terms come from the server; `get_lender_status` / `get_credit_status` output lands in the inbox |
| Payment with principal/interest split | no | partial | no | No payment card; scheduled payments are engine-side, and there is no split shown |
| Collateral and lien gate | partial | partial | no | `pledge_collateral`, `release_lien`, `pay_off_lien` raw forms; no pledged-asset panel |
| Refinance with fees and break-even | partial | partial | no | `refinance_loan` raw form; no old/new comparison |
| Covenant tracker before breach | no | no | no | Covenants are not projected into `TurnContext` |
| Amortisation table reconciled to the ledger | no | no | no | No loan schedule view; `get_balance_sheet` returns text |
| Late/default explanation | no | partial | no | Notices may appear in the inbox; no persistent status |

## Gaps

- No term-loan identity in the dashboard: a loan exists as a record id and an aggregate debt number.
- The offer is a wall of schema fields; total interest, APR and monthly payment are not computed in the UI.
- Collateral is not listed with values or lien state, so a blocked sale is a surprise.
- Refinancing has no fee or break-even preview, which is exactly where the prompt warns about a duplicate-id guard.
- The amortisation schedule is not exposed as data.

## Proposed UX

- **Term loan card** (Finance desk): balance, rate, monthly payment, next due date, payoff date, collateral chip, covenant status.
- **Offer dialog:** principal, rate, APR, term, total interest, monthly payment, fees, collateral required, and a "Compare with operating line" hint. All terms read-only. Accept requires a confirmation that names the first payment and the payoff date.
- **Amortisation table:** payment number, date, payment, interest, principal, remaining balance. Scrollable, keyboard navigable, exportable as a plain table.
- **Collateral panel:** each pledged asset with value, lien state and "cannot sell until released"; a Sell attempt explains the lien and offers payoff/substitution.
- **Covenant tracker:** threshold, current value, status, check day 306.
- **Refinance dialog:** old versus new schedule side by side, fees, total interest change and break-even month; a guard message when the path would duplicate the loan record.
- **Payment card:** "Payment 4 of 36 - $820 ($610 interest, $210 principal)" with a ledger link.

## Data and server needs

- Project loan state into `TurnContext.finance`: each loan's principal, balance, rate, term, payment, next due day, payoff day, collateral ids, covenant values and status. `FinanceView` currently has only aggregate debt.
- Expose the amortisation schedule (either as a projection or a dedicated `/api/sessions/:id/finance` route) so the table is not rebuilt client-side.
- Project pledged collateral with asset id, value and lien state; `records.ts` lists assets but not lien state.
- Add structured `details` to `TurnResultView` for payment split, fees and refinance break-even.
- Provide a preview for `request_credit` and `refinance_loan` so the offer and refinance dialogs show server-computed numbers.
- Keep rate and terms read-only; never render a rate input.

## Accessibility

- Keyboard: offer dialog, payment table navigation, refinance.
- Numbers right-aligned and tabular; currency with commas.
- Covenant status icon plus text; charts have tables; table captions for screen readers.
- Reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take a loan, see the schedule and make a payment without JSON.
- [ ] Rate and terms are read-only and derived from lender state.
- [ ] Collateral and the lien gate are visible before and after.
- [ ] Covenants and the check day are visible ahead of time.
- [ ] The amortisation table reconciles to the ledger.
- [ ] Refinancing shows fees and break-even.

## Core dependencies (out of scope)

- Underwriting, interest accrual and covenant evaluation live in the engine.
- Refinancing currently can bypass the duplicate-id guard and compound a fee; that is a core guard dependency. The UI must show the actual posted fees.
- Collateral valuation is engine-side.
