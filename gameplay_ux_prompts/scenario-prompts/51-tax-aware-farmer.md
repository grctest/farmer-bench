# Tax-aware farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/51-tax-aware-farmer.md`. Focus: the Guided Farm experience of planning around tax elections, filings and year end.

## Player fantasy

You are the farmer who reads the fine print and keeps a calm ledger: you buy the machine in the right year, you know what your basis is, and filing day is a checked list - not a scramble. You want to feel the tax code as a set of honest choices with real consequences, and to never be surprised by a penalty.

## Goals

- **See your tax position:** measured income, purchase basis, §179/bonus/MACRS outputs, prepayments, property-tax installments and filing state, all from one state-derived view.
- **Understand elections:** compare what-if forms against the actual election state, and know exactly which asset class or expense-versus-depreciate choice the engine records for you - and which you cannot choose yet.
- **Time capital purchases:** buy or sell machines, structures and land with their basis, prepaid-expense accounting and depreciation consequences shown before the money moves.
- **File without penalties:** the day-300 window, one filing per crop year, measured income, prepayment application or refund, unsupported-deduction assessment, and the underpayment penalty explained if it posts.
- **Keep property tax and gains straight:** installments on the Night schedule, land-sale gains posted once, and machine/structure disposals shown honestly even where treatment differs.
- **Close the year:** P&L, balance sheet and cash-flow views that are real, with a trial balance that reconciles.
- **Prove the plan:** tax due, refunds, penalties, property tax, gains, prepaid assets and terminal NAV across a season and a second filing cycle.

## Where it appears

- **Guided Farm:** the Finance desk with a "Tax desk" header (tax position, filing window, next installment, prepaid balance), the election sheet, the basis ledger, the filing checklist, the property-tax card and the year-end close sheet.
- **Manual:** the finance, finance-tax, finance-filings, observe, machinery, structures, leases and inputs tool groups (`get_tax_status`, `get_tax_forms`, `file_tax_return`, `pay_estimated_tax`) - brief here.
- **AI cockpit:** a job view of basis recording, filings, penalties and Night tax events with codes - brief here.

## Core loop

1. **Notice** the Tax desk: estimated tax due, filing window open or closing, a purchase this year with a basis, a property-tax installment near.
2. **Choose** the move: buy or sell an asset, pay estimated tax, open the forms, file the return, review the close.
3. **Confirm** after a preview of basis recorded, depreciation or expensing effect, cash out, and the tax due after.
4. **See** the result: basis ledger updated, prepayment posted, return filed with an assessment or refund, penalty (if any) with its reason.
5. **Plan** the next purchase and the filing on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the position | Tax desk header | - | Income, basis, deductions, prepayments, installments, filing state |
| Open the forms | Election sheet | Asset, what-if inputs | Form view with what-if numbers - no mutation |
| Buy a machine / structure | Machinery or structures | Item | Records basis, posts cash, schedules depreciation |
| Sell a machine / structure | Machinery or structures | Asset | Posts the sale; any gain treatment shown |
| Buy or sell land | Land desk | Parcel | Records basis; land sale gain posts at the engine step |
| Order inputs | Inputs | Product, quantity | Prepaid inputs within the cap are recorded |
| Pay estimated tax | Filing checklist | Amount | Posts a prepayment to the tax account |
| File the return | Filing checklist | Return | Assesses tax due, applies prepayments, posts refund or penalty |
| Review property tax | Property-tax card | - | Shows installments and what the Night posted |
| Close the year | Close sheet | - | P&L, balance sheet and cash flow with a trial balance check |

- **Estimated payment:** a bounded currency input (0 to cash on hand) in $, defaulted to the shortfall against the safe harbour, with cash after shown beside it.
- **What-if fields:** visibly marked "preview" and never written to state; each preview field sits beside the engine's actual value so the two cannot be confused.
- **Asset purchase:** the asset is a picker from owned and buyable items with basis on the row; the election applied is a read-only named value, not a typed code.

## Screens and panels

- **Tax desk header:** estimated tax due, prepaid tax, property tax next, filing window countdown, basis this year, a "read the forms" link.
- **Election sheet:** the current election state by asset, what-if fields clearly marked "preview", and a plain explanation: "The engine records the election from your purchase basis; you cannot change the asset class yet."
- **Basis ledger:** one row per asset: cost, year acquired, basis remaining, depreciation this year, election applied, and a link to its source purchase.
- **Filing checklist:** each step - income measured, deductions applied, prepayments, day-300 window, file - with a checkmark, a due date and the result after filing.
- **Property-tax card:** parcel, assessed value, installment amounts and dates, posted or due.
- **Year-end close sheet:** P&L lines, balance sheet, cash flow, and a trial-balance check with a pass/fail strip.
- **Season tax recap:** tax due, refunds, penalties, property tax, gains, prepaid assets, and a plain "what changed your bill".
- **Empty state:** "No tax events yet. A purchase or a sale records basis; the filing checklist opens near day 300."

## Feedback and consequences

- **Before commitment:** basis recorded, depreciation or expensing effect, cash out, tax due after, and whether an election applies automatically.
- **After commitment:** basis ledger row, a receipt, and a journal line ("Bought combine: basis $120,000; MACRS scheduled; no §179 elected this year").
- **Warnings:** filing window closing, estimated tax unpaid, property tax due, a sale with gain not yet posted, unsupported deduction ignored.
- **Never hide:** that an expensing alias was ignored because no election mutation exists, that a what-if is not a filing, or that a penalty has a reason and a rate.
- **In-dialog receipt:** each purchase, payment and filing ends on a receipt - basis recorded, depreciation or expensing applied, cash out and tax due or refund - with the journal line and a link to the basis ledger.
- **Deal visible before commitment:** the filing dialog shows assessed tax, prepayments applied and the cash effect before the file button; the purchase dialog shows basis and the depreciation schedule before the money moves.

## Progression and unlocks

- **New player:** one purchase with a basis and one estimated payment - "Buy something and see its basis" then "Pay an estimate".
- **Mid game:** the forms view, a filing with a refund or a small penalty, the property-tax card.
- **Later:** a land sale gain, a second filing cycle, and a year-end close with a reconciled trial balance.

## Failure and recovery

- "The return cannot be filed before day 300." -> show the window and the estimate that can be paid now.
- "Cash is short for this filing; the return was not filed." -> offer paying a partial estimate or a credit draw; nothing is half-posted.
- "A deduction alias was ignored: the election is recorded from purchase basis." -> show the election applied and the ignored input.
- "You already filed for this crop year." -> show the filed return and the amendment path if any.
- "An underpayment penalty posted: estimated payments were below the required level." -> show the shortfall and the next year's estimate.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Property tax and depreciation post at Night; the desk shows what posted and when.
- Payroll appears as posted expense affecting taxable income; the desk shows the total, not a rate to compute.
- No automation files a return or changes an election for the player.

## Accessibility and comfort

- Keyboard path: Finance desk -> card -> dialog -> confirm; focus trapped and restored.
- No color-only status: filed, due, ignored and penalty each carry an icon and a word.
- Money tabular with units; percentages to one decimal; dates written out.
- Forms and close statements have table views with text summaries.
- Reduced motion turns off count-ups; final numbers appear.
- 8th-grade copy; "basis", "depreciation", "§179", "MACRS", "prepayment" and "underpayment penalty" are explained on first use.
- At 360 px the desk header, basis ledger and filing checklist stack without horizontal overflow; money fields keep 44 px targets, and axe reports no serious/critical violations with the filing dialog open.
- Filed, due, ignored and penalty states are words in the accessible name, not only an icon colour.

## Player mental model and learnability

- **Prerequisites:** tax is paid on income; assets lose value over time for tax; paying early can avoid a penalty; a sale can create a gain.
- **Likely misconception:** that entering a number in a form changes the tax outcome, or that a what-if is a filing. The election sheet must say which fields preview and which the engine decides, and the filing receipt must show the assessed result; the recap is the correction.
- **First success:** buying an asset and seeing its basis and depreciation in the ledger.
- **Teaching order:** basis from a purchase -> depreciation -> estimated payment -> filing -> property tax -> a sale gain -> year-end close.
- **Safe practice:** practice mode; what-if forms never mutate; every filing is previewed with tax due and cash effect; nothing posts without confirm.

## Usability risks

- **A what-if is mistaken for an election** - prevention: preview fields are styled and labeled, with a line stating the engine records the election from basis; recovery: the filed return shows the real treatment.
- **The penalty appears without a cause** - prevention: the receipt explains the shortfall and rate; recovery: next year's estimate suggestion.
- **A land sale gain is assumed to post immediately** - prevention: the sale card shows when the gain posts; recovery: the ledger row once posted.
- **The public report is assumed to be the full statements** - prevention: the close sheet labels each view and the trial-balance check; recovery: the named enabling view.
- **A what-if is mistaken for an election** - prevention: preview fields are styled, labelled "preview, not filed", and the actual election value sits beside them; recovery: the filed return shows the real treatment.
- **A figure the engine has not published reads as $0 tax** - prevention: it says "not published", never zero; recovery: the link to the engine report.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, then curiosity as the forms make sense.
- **During:** careful, satisfying attention - basis, election, prepayment, a checklist that closes.
- **After:** relief at a filed return with a small refund; resolve when a penalty teaches.
- **Peak and ending:** the year-end close with a balanced trial balance is the peak; the tax recap's "what changed your bill" is the ending. Remove the feeling of an opaque authority: every number has a rule and a source.

## Juice and feedback moments

- **Return filed** (level 2): the checklist folds to filed and the assessment counts to its value; reduced motion: final value; sound: a stamp, opt-in.
- **Refund posted** (level 3): the refund line settles into cash; reduced motion: static final; sound: quiet coin, opt-in.
- **Penalty posted** (level 2): a calm amber card with the shortfall and rate; reduced motion: static card; sound: one low note, opt-in.
- **Trial balance checks** (level 2): the pass strip settles green with the totals matching; reduced motion: static strip; sound: none.

## Open questions

- Should the election choice ever be the player's, and if so, with what guardrails?
- Is the forms view or the basis ledger the better first lesson?
- How much of the return should be visible before the file button?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] What-if form fields are visually distinct from live values and never mutate state.
- [ ] The election sheet states which elections the engine records and which the player cannot change.
- [ ] Every purchase shows the basis it records before confirm, and the ledger keeps it once.
- [ ] The filing checklist shows the day-300 window, the once-per-year guard, the assessed tax, the prepayment application and any penalty with its reason.
- [ ] Property-tax installments show dates and posted amounts.
- [ ] The close sheet reconciles the trial balance and labels each statement view.
- [ ] The recap separates tax due, refunds, penalties, property tax and gains.
- [ ] Assets, parcels and filings are pickers; no raw id or tool name appears on the Tax desk.
- [ ] Payment amounts are bounded by cash and defaulted to the safe-harbour shortfall, with cash after shown.
- [ ] What-if fields are labelled preview and cannot mutate state; the engine-recorded election is shown beside them.
- [ ] The filing preview shows assessed tax, prepayments and refund or penalty before confirm, and the receipt repeats them.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a what-if does not change the filed return.

## Core dependencies (out of scope)

- Tax rates, §179 limit, bonus depreciation percentage, MACRS lives and prepaid caps are calibration values; taxable income, depreciation schedules and penalty math are engine authority.
- Election recording, filing guards, underpayment penalties and property-tax Night postings are engine rules.
- Basis recording, capital gain on land, machine and structure disposals and prepaid input accounting are engine state.
- Ledger close, trial balance, P&L, balance sheet and cash flow are engine reports the UI displays.
- Any value the engine does not publish (for example next year's exact tax bill) keeps an honest unavailable state instead of a UI estimate.
