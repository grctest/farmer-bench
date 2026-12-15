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

- Principal is a whole-dollar field bounded by the lender's minimum and maximum, term is a select of the allowed month counts, and collateral is an asset picker showing each asset's value and lien state; the rate is read-only.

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
- **Receipt, in the dialog:** accepting an offer keeps the dialog open with the seal, the first payment line, the loan named by asset and lender (id in a disclosure) and a link to the amortisation table - it does not close into a toast.
- **Deal visible before commitment:** the offer restates principal, APR, monthly payment, total interest, fees and collateral before "Accept", and the refinance sheet shows old versus new payment with the break-even month.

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
- At 360 px the amortisation table becomes stacked labelled rows (payment, interest, principal, balance) with no horizontal overflow, keeping its caption.
- Axe serious/critical clean on the offer dialog and collateral panel; each pledge's accessible label names the asset and "cannot sell until released".

## Player mental model and learnability

- **Prerequisites:** the student knows a loan is borrowed money repaid with interest and that big assets can be pledged.
- **Likely misconception:** the rate is negotiable by typing it. Pricing comes from prime plus standing, and every rate field must be read-only with the build shown.
- **First success:** inspect an offer, accept it, make one payment, and find that payment in the amortisation table and the ledger.
- **Teaching order:** the offer and its numbers, acceptance and cash, the amortisation table, covenants and collateral, refinance.
- **Safe practice:** a small starter loan against a low-value asset lets the first payment and the first covenant check pass without stress.

## Usability risks

- **Selling a pledged asset** - prevention: the collateral panel and the asset's sale screen show the lien and "cannot sell until released"; recovery: the block names the loan and offers "Pay it down or substitute collateral".
- **Missing a covenant until the check day** - prevention: the covenant tracker shows threshold, current value and days to day 306 with an early Inbox notice; recovery: the breach card lists the gap and the cure options.
- **Reading the monthly payment as the total cost** - prevention: the offer dialog shows total interest and APR beside the payment; recovery: the amortisation table totals interest paid.
- **Refinancing into a duplicate or fee-heavy path** - prevention: the refinance dialog compares old and new schedules with fees and break-even; recovery: the guard refuses a duplicate loan record and shows the actual posted fees.
- **A disabled "Accept offer" with an invisible reason** - prevention: insufficient collateral, a covenant hold or the run horizon each print beside the button; recovery: the button links to the collateral picker or a smaller principal.
- **An estimated APR read as the settled rate** - prevention: the offer labels the rate as the lender's quoted APR and lists fees separately; recovery: the amortisation table and ledger are the settled source.

## Emotional experience and pacing

- **Before:** ambition mixed with weight ("this is a long commitment").
- **During:** responsible routine at each payment, with a check when a covenant nears.
- **After:** pride at a lower balance or a clean refinance; clarity at a breach.
- **Peak and ending:** the payoff month is the peak; the interest-paid total and standing are the ending.

## Juice and feedback moments

- **Loan accepted** (level 2): cash credits and the loan card appears with its schedule; reduced motion: instant card; sound: stamp, opt-in.
- **Payment posted** (level 2): the balance and amortisation row update together; reduced motion: instant update; sound: none.
- **Covenant status change** (level 1): the tracker flips to Watch or Breach with text and icon; reduced motion: same; sound: none.
- **Payoff** (level 3): the balance reaches zero and the lien badges clear; reduced motion: final state; sound: none.

## Open questions

- Do students learn the amortisation split better from the table or from one annotated payment?
- Is the day-306 covenant check far enough ahead to feel fair?
- Should refinance be taught before or after the first payoff?

## Acceptance criteria

- [ ] A student can take a loan, see the schedule and make a payment without JSON.
- [ ] Rate and terms are read-only and derived from lender state.
- [ ] Collateral and the lien gate are visible before and after.
- [ ] Covenants and the check day are visible ahead of time.
- [ ] The amortisation table reconciles to the ledger.
- [ ] Refinancing shows fees and break-even.
- [ ] Late/default consequences are explained and remembered.
- [ ] The AI cockpit can replay the underwriting and payments.
- [ ] No raw tool name, JSON or loan/asset id appears on the offer, card or amortisation surface; ids sit in a disclosure.
- [ ] Every number is bounded and unit-labelled ($, %, months), the rate is read-only, and the term picker defaults to the shortest schedule that fits the payment.
- [ ] The offer shows total interest, APR and collateral before acceptance, and the payment posts with an in-dialog receipt that matches the amortisation row.
- [ ] At 360 px there is no horizontal overflow, axe is serious/critical clean, and covenant status is icon + word.
- [ ] A test names the pledged-asset sale block and the refinance duplicate guard.

## Core dependencies (out of scope)

- Underwriting, interest accrual and covenant evaluation live in the engine.
- Refinancing currently can bypass the duplicate-id guard and compound a fee; that is a core guard dependency. The UI must show the actual posted fees.
- Collateral valuation is engine-side.
