# Liquidity-manager farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/34-liquidity-manager-farmer.md`. Focus: the Guided Farm experience of keeping a farm solvent through a full season.

## Player fantasy

You are the farm's treasurer: calm, early, and never surprised. Your satisfaction is a payable wall that stays paid, a line of credit used like a tool, and a covenant that never becomes a crisis. You want to feel the tight week coming before it arrives - and to steer through it.

## Goals

- **Read the position every round:** cash, debt, NAV in both bases, the payable wall, the credit rating, borrowing headroom and covenants in one glance.
- **Project honestly:** a cash outlook from known payables that says plainly what it does not model (receivables, scheduled income) instead of pretending to be a full forecast.
- **Borrow deliberately:** the operating line, term products and emergency micro credit within their caps, with state-derived rates and terms - never a caller-supplied rate.
- **Service faithfully:** repay the line, refinance when it helps, and see interest, term installments and period charges reconcile once.
- **Keep covenants green:** file lender packages, pledge and release collateral, watch headroom, and act before a test fails.
- **Follow the alerts:** every warning leads to its exact next tool, and no cash warning is ever truncated away.
- **Prove solvency:** a season recap that says whether disciplined borrowing and repayment kept the farm solvent and profitable - and a second tight-window cycle that does the same.

## Where it appears

- **Guided Farm:** the Finance desk with a "Cash room" header, the payable wall, the credit card stack, the covenant board, the collateral shelf and the alerts inbox; the Settlement desk for postings.
- **Manual:** the finance, finance-credit, observability and observe tool groups (`get_upcoming_obligations`, `project_cash_flow`, `get_credit_status`, `get_lender_status`, `borrow_operating_line`, `repay_operating_line`) - brief here.
- **AI cockpit:** a job view of credit requests, disbursements, interest accruals, covenant checks and rejected calls with codes - brief here.

## Core loop

1. **Notice** the Cash room: cash, next payable with days, line drawn versus limit, covenant status, an overdraft or distress alert.
2. **Choose** the move: borrow, repay, refinance, file a lender package, pledge collateral, or pay an obligation.
3. **Confirm** after a preview of rate, fees, cash received, debt after, and the covenant effect.
4. **See** the posting: cash and debt rows settle together, the wall updates, and a journal line explains it.
5. **Plan** the next window: the upcoming payables and the cash shortfall if any, on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the position | Cash room header | - | Cash, debt, NAV both bases, next payable, rating, covenant state |
| Project cash | Cash room > Projection | Horizon | Horizon-sorted payables, cash on hand, shortfall - labeled payables-only |
| Draw the operating line | Credit card stack | Amount | Cash posted, line drawn; shows rate and remaining headroom |
| Request term credit | Credit card stack > Request | Product, amount, purpose | Underwriting decision, terms, scheduled disbursement |
| Request emergency micro | Credit card stack > Emergency | Amount within cap | Small short-term credit with its period charge |
| Repay the line | Credit card stack > Repay | Amount | Cash and debt reduce together |
| Refinance a loan | Credit card stack > Refinance | Loan, new terms | Replaces terms; previews the change in payment |
| File a lender package | Covenant board | Documents | Updates package status and review window |
| Pledge collateral / release lien | Collateral shelf | Asset, loan | Updates borrowing base and lien markers |
| Pay an obligation | Payable wall | Item | Clears it; posts cash once |

- Draw, repay and refinance amounts are bounded number fields (min 1, max the line headroom or the balance owed, whole dollars) with a $ unit chip, a "pay the full amount" shortcut and the remaining headroom shown live under the field; a request's horizon is a bounded day stepper.
- Loan, collateral asset and payable are pickers listing the farm's own entities with their state (drawn/limit, pledged value/lien holder, amount/due date), never free-text ids; a loan the player cannot afford to refinance is grouped under "Not available" with the engine reason.

## Screens and panels

- **Cash room header:** a big cash number, debt number, NAV with a basis toggle, line drawn/limit bar, rating chip, covenant light, next payable chip.
- **Payable wall:** horizon-sorted rows - rent, payroll, tax, premium, interest, installment - each with amount, date, funding source and a pay action; grouped by week with a week total.
- **Projection drawer:** a simple table of payables by date against cash, a shortfall band highlighted, and an explicit note: "This projection lists known payables only; receivables and scheduled income are not included."
- **Credit card stack:** one card per product - operating line, term loan, emergency micro - with limit, drawn, rate, next payment, remaining headroom, and a request or repay verb.
- **Covenant board:** each covenant with its threshold, current value, headroom, status (clear, watch, breach), last check, and the package documents it needs.
- **Collateral shelf:** each asset with its pledged value, the lien holder, and a release action.
- **Alerts inbox:** each alert with severity, the exact tool it points to, and a resolve action.
- **Season recap:** cash, debt, NAV both bases, interest and fees paid, covenants hit or missed, and a plain verdict on solvency with the bankruptcy classification if reached.
- **Empty state:** "No credit yet. The first card is the operating line; the covenant board fills when you draw it."

## Feedback and consequences

- **Before commitment:** rate, fees, cash in, debt after, monthly payment, covenant effect, and the headroom left.
- **After commitment:** cash and debt deltas, a ledger receipt, the wall updated, and a journal line ("Drew $12,000 on the operating line at 8.4%; headroom $8,000").
- **Warnings:** payable overdue, line near limit, covenant watch or breach, overdraft distress, disbursement pending, interest posted.
- **Never hide:** that a projection excludes receivables, that a rate is state-derived (not chosen by the player), or that a covenant breach has a remedy with a cost.
- **In-dialog receipt:** every borrow, repay, refinance or payment ends on a receipt stage inside the same dialog - cash and debt rows settling together, the rate and fees posted, the covenant light after, and the journal line - with "Do another" rather than a toast elsewhere.
- **Deal visible before commitment:** the credit dialog shows rate, fees, cash in, debt after, monthly payment, covenant headroom after and the remaining line headroom, sourced from engine values, before the confirm button.

## Progression and unlocks

- **New player:** cash and one payable - "Pay your first obligation" then "Open the projection".
- **Mid game:** the operating line, a term loan, a covenant and a lender package.
- **Later:** collateral management, refinancing, emergency micro, a covenant remedy, and a full season with a tight window survived.

## Failure and recovery

- "Cash is short for this payable; drawing the line would cover it." -> offer the draw with its rate and covenant effect.
- "The operating line is at its limit." -> show term credit, asset sale or receivable options.
- "A covenant was breached; a remedy fee and rate step-up apply unless cured." -> show the cure action and cost.
- "The lender package is incomplete; the line is frozen until review." -> list the missing documents with links.
- "A sale is blocked because the asset is pledged as collateral." -> name the loan and the release path.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Payroll and workers' compensation are posted lines on the wall with a plain total and reason - no rate the player must compute.
- Automatic line draws and overdraft distress appear as alert cards with the amount and the cause.
- No automation borrows for the player; the cockpit may recommend, the player confirms.

## Accessibility and comfort

- Keyboard path: Cash room -> card -> dialog -> confirm; focus trapped and restored; the wall navigable by arrows.
- No color-only covenant or cash status: light, icon and word ("Watch - 92% of threshold").
- Money is tabular with a currency unit and cents as appropriate; dates are written out with relative days.
- Charts (cash over time, NAV buckets) have text summaries and table toggles.
- Reduced motion turns off counters and warning pulses; values appear final.
- 8th-grade copy; "principal", "interest", "collateral", "covenant" and "NAV" are explained on first use.
- Keyboard path is complete: the Cash room card -> credit dialog -> amount field -> confirm, with the payable wall navigable by arrow keys, focus trapped in the dialog and returned to the originating card on Escape.
- At 360 px the cash header stacks number over number, the payable wall and credit cards go one column, and no horizontal overflow appears; card verbs and wall rows are 44 px targets; axe is clean (no serious/critical) on the Cash room and an open credit dialog; the amount field's accessible name matches its visible label and unit ("Amount, dollars"), and covenant status is never colour alone.

## Player mental model and learnability

- **Prerequisites:** a loan has a principal, a rate and a due date; cash on hand differs from wealth; obligations arrive on dates.
- **Likely misconception:** that cash equals profit, or that a higher line is free money. The header must put cash, debt and NAV side by side, and the preview must show the debt after every draw; the recap is the correction.
- **First success:** paying one payable and seeing the wall shrink.
- **Teaching order:** payables -> projection -> operating line -> interest -> term credit -> covenant -> collateral.
- **Safe practice:** practice mode; every borrow, repay and refinance is previewed with its cash, debt and covenant effect; nothing is submitted without confirm.

## Usability risks

- **The projection is trusted as a full forecast** - prevention: the drawer states payables-only and shows a "not included" list; recovery: the financial report shows the historical cash flow for comparison.
- **NAV is assumed to equal cash or resale value** - prevention: the basis toggle labels what NAV includes and the cash line stays separate; recovery: the bucket breakdown.
- **A lien block looks like a bug** - prevention: the blocked card names the loan and the release tool; recovery: link to the release action.
- **A pending disbursement is counted as cash** - prevention: pending credit is shown in its own "coming" lane; recovery: the cash balance updates only when posted.
- **A missing projection value reads as zero shortfall** - prevention: an unscheduled payable or unpublished line shows "not projected" and the drawer lists it, never a silent 0; recovery: the financial report's historical cash flow for comparison.
- **A rate looks player-chosen** - prevention: the rate is shown as a read-only engine value with its source ("set by the lender from your rating"), never an editable field; recovery: the credit status panel explains the rate's drivers.
- **A covenant row is disabled with an invisible reason** - prevention: a package or remedy that cannot be filed says why under the action ("missing: balance sheet"); recovery: the checklist links the missing document.

## Emotional experience and pacing

- **Before:** alertness - the farm is a business and the week has a shape.
- **During:** steady care while reading a covenant or comparing a draw to a repayment; a spike of tension at a breach warning.
- **After:** relief when the wall clears; resolve when a month is tight but survived.
- **Peak and ending:** surviving a tight window without a breach is the peak; the season's solvency verdict is the ending. Remove panic: every alert has a next action and a number.

## Juice and feedback moments

- **Payment posts** (level 2): the cash and debt rows settle together and the wall row folds away; reduced motion: final values; sound: one soft ledger click, opt-in.
- **Covenant warning** (level 2): the covenant light turns watch with the headroom number and the cure action; reduced motion: static light; sound: one low note, opt-in.
- **Loan closes** (level 3): the collateral chip releases and the debt bar empties to zero; reduced motion: static final state; sound: quiet completion, opt-in.
- **Tight window survived** (level 3): the week total clears and the recap marks the window green; reduced motion: static mark; sound: a quiet exhale, opt-in.

## Open questions

- How much accounting does a student need before the covenant board is meaningful?
- Should the desk lead with cash flow or with NAV for a first-time player?
- Is the emergency micro credit a lesson or a crutch?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The projection is labeled payables-only and lists what it does not model.
- [ ] A credit preview shows rate, fees, cash in, debt after and covenant effect from engine values.
- [ ] Every payable row shows its date and funding source, and no high-severity alert is truncated.
- [ ] Covenant status shows threshold, current value, headroom and the next remedy.
- [ ] A lien block names the loan and offers the release path.
- [ ] Cash and debt reconcile to the ledger after every borrowing or repayment.
- [ ] The recap states solvency and the bankruptcy classification if reached, with both NAV bases.
- [ ] No raw tool name, engine id or JSON appears on the Cash room, a credit card or a receipt; the line, loan and asset are named as the player knows them.
- [ ] Every amount is bounded by the headroom or balance, unit-labelled, and defaulted to a defensible value; an over-limit entry shows its error at the field.
- [ ] Cash, debt, headroom and covenant state sit next to the choice, and the projection's payables-only scope is visible on the drawer itself.
- [ ] A borrowing ends in an in-dialog receipt, and a test names it: drawing the line updates cash and debt together and the covenant headroom after.

## Core dependencies (out of scope)

- Underwriting, credit products, rates, caps, denial reasons, disbursement timing and interest accrual are engine authority.
- Covenant thresholds, tests, remedies, borrowing base, collateral eligibility and lien enforcement are engine rules.
- The Night finance order, payable items, overdraft distress and bankruptcy classification are engine authority.
- Ledger postings, NAV computation and invariant checks are engine state the UI reads.
- Any value the engine does not publish (for example a lender's private approval odds) keeps an honest unavailable state instead of a UI estimate.
