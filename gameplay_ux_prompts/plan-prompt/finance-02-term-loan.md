# Term loan - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-02-term-loan.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are taking on a long-term commitment to buy land, a machine or a building, and living with the schedule you signed. It should feel weighty and clear: the amortisation table is honest, the collateral is named, and the lender remembers how you pay.

## Goals

- Make the term loan legible: principal, rate, term, payment schedule, fees, collateral.
- Teach that pricing comes from prime plus standing, never a caller-supplied rate.
- Make collateral and the lien gate concrete: what is pledged, what cannot be sold, what happens at default.
- Show covenants and the day-306 check before they bite.
- Make refinancing understandable, including its costs and guards.
- Keep every cash movement exact and reconcilable.

## Where it appears

- **Guided Farm:** Finance card "Term loan"; Shop financing option on big purchases ("Finance this"); Inbox payment and covenant notices; deadline rail; journal.
- **Manual:** Finance tools (issue loan, refinance, repay, inspect), credit dashboard, ledger, collateral list.
- **AI cockpit:** Trace shows the underwriting decision, issue, payments and refinance.

## Core loop

1. **Notice** a big purchase and the financing option.
2. **Choose** term loan versus cash or operating line.
3. **Confirm** principal, rate, term, payment and collateral.
4. **See** the cash arrive and the amortisation schedule.
5. **Pay** on time; watch covenants and collateral.
6. **Refinance** or pay off when it helps.
7. **Review** interest paid and standing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Issue loan | Finance → Term loan → New | Principal, term, collateral | Offer and amortisation schedule |
| Accept offer | Offer dialog | Confirmation | Cash credited; loan recorded |
| Make payment | Loan card → Pay | Amount or scheduled | Principal/interest split posted |
| Refinance | Loan card → Refinance | New terms | Old loan replaced; fees shown |
| Inspect terms | Loan card → Terms | - | Rate build, schedule, collateral, covenants |
| Sell collateral | Asset → Sell | - | Blocked while pledged |

## Screens and panels

- **Term loan card:** balance, rate, monthly payment, next due date, payoff date, collateral chip, covenant status.
- **Amortisation table:** payment number, date, payment, interest, principal, remaining balance; scrollable and exportable as a plain table.
- **Offer dialog:** principal, rate, APR, term, total interest, monthly payment, fees, collateral required, and a compare-with-operating-line hint.
- **Collateral panel:** each pledged asset with its value, lien state and "cannot sell until released" label.
- **Covenant tracker:** thresholds, current value, status, check day 306.
- **Reputation panel:** standing and its multiplier.
- **Refinance dialog:** old versus new schedule, fees, break-even month.

## Feedback and consequences

- **Before:** full payment schedule preview and total interest.
- **After:** ledger line and updated balance; "Payment 4 of 36 - $820 ($610 interest, $210 principal)".
- **Covenants:** "Current ratio 1.1 - below the 1.2 covenant."
- **Lien:** "This tractor is collateral for your term loan. Pay it down or substitute collateral to sell it."
- **Late:** "Payment 2 days late - fee applied and standing reduced."
- **Default:** "Default recorded. The lender may call the loan."
- **Refinance:** "Refinance adds $X in fees and extends payoff to Y. Break-even in Z months."

## Progression and unlocks

- Appears when a large purchase is considered or Finance is opened.
- Tutorial chain: inspect an offer → accept → make one payment → read the amortisation.
- Later objectives: pay off a loan, refinance to a lower rate, avoid a covenant breach, and keep standing high.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Insufficient collateral | "More collateral required." | Pledge another asset |
| Missed payment | "Late fee + standing hit." | Pay now |
| Covenant breach | "Covenant breached." | Cure before the check day |
| Lien-blocked sale | "Pledged asset - release first." | Repay/substitute |
| Duplicate settlement | "Already posted." | Refresh |
| Refinance guard | "This refinance would duplicate the loan record." | Choose a clean refinance path |
| Fractional amount | "Whole dollars only." | Round |

## Workers and automation

- The accountant contact can project payments and covenant status.
- Scheduled payments run automatically if the engine supports autopay; otherwise the player confirms each.
- Batch: accept loan, buy the asset, make a payment.

## Accessibility and comfort

- Keyboard: offer dialog, payment table navigation, refinance.
- Numbers right-aligned and tabular; currency with commas.
- Covenant status icon + text.
- Charts have tables.
- Reduced motion.
- Screen-reader table captions.

## Acceptance criteria

- [ ] A student can take a loan, see the schedule and make a payment without JSON.
- [ ] Rate and terms are read-only and derived from lender state.
- [ ] Collateral and the lien gate are visible before and after.
- [ ] Covenants and the check day are visible ahead of time.
- [ ] The amortisation table reconciles to the ledger.
- [ ] Refinancing shows fees and break-even.
- [ ] Late/default consequences are explained and remembered.
- [ ] The AI cockpit can replay the underwriting and payments.

## Core dependencies (out of scope)

- Underwriting, interest accrual and covenant evaluation live in the engine.
- Refinancing currently can bypass the duplicate-id guard and compound a fee; that is a core guard dependency. The UI must show the actual posted fees.
- Collateral valuation is engine-side.
