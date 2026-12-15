# Debt-spiral / bankruptcy farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md`. Focus: the Guided Farm experience of borrowing to the edge, seeing the wall coming, and learning what insolvency honestly means.

## Player fantasy

You are the farmer who keeps the line open one more week: refinance, pledge, take the emergency loan, miss one payment. The fantasy is *seeing the wall before you hit it*: every number the game shows - the payable wall, the covenant headroom, the true cost of emergency debt - is trustworthy enough that the spiral is something you can choose to leave, not something that ambushes you.

## Goals

- **Credit is explained**: a denied loan says why (rating, collateral, covenant, capacity) and what would change it, with the FSA fallback offered where it exists and the emergency micro-credit cap shown.
- **Covenants are readable**: headroom, the trigger line, the remedy and the cost of breach are visible before a draw, not after.
- **Collateral is honest**: a pledged asset shows the lien, the borrowing base it supports, and why it cannot be sold without release.
- **Distress is itemized**: overdraft interest and emergency-loan interest are separated and shown as a running cost, not buried in a total.
- **The wall is predictable**: upcoming obligations and a projected cash flow show the shortfall day before it arrives, with the basis of every estimate labeled.
- **Night posts once**: penalties and interest appear exactly once per pass, in the documented order, and the settlement ticket shows them.
- **The terminal check is consistent**: the same bankruptcy reason appears in the dispatcher refusal, the snapshot and the score, at the documented threshold.
- **Recovery is real**: if the player repays, the covenant clears and the run continues.

## Where it appears

- **Guided Farm:** Finance desk (cash, debt, NAV cards), the Payables wall, the Lender desk (credit request, covenant detail, collateral pledge/release), Settlement desk (last Night ticket), and the Integrity desk's distress summary.
- **Manual:** the finance and credit tool group - `get_upcoming_obligations`, `project_cash_flow`, `request_credit`, `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`, `pledge_collateral`, `release_lien` - brief.
- **AI cockpit:** the calls made, the rejected credit calls with denial reasons, and the settlement deltas - brief.

## Core loop

1. **Notice** the Finance desk headroom strip: cash, payable due next, covenant status, days of runway.
2. **Choose** an action: draw, repay, pledge, refinance, or throttle spending.
3. **Confirm** after a preview that shows the interest, the covenant impact and the projected runway change.
4. **See** the Night ticket: interest, penalties, payments, and the new headroom.
5. **Plan** for the next due date, with the projected shortfall flagged on the calendar.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the payable wall | Finance desk | horizon | obligations by date with amounts and sources |
| Project cash flow | Finance desk | horizon, assumptions | projected balance with the shortfall day marked |
| Request a loan | Lender desk | product, amount, term | decision with reason or approval and terms |
| Draw the operating line | Lender desk | amount | cash up, debt up, covenant headroom down |
| Pledge collateral | Lender desk | asset | borrowing base up; the asset shows a lien |
| Release a lien | Lender desk | asset | allowed only when the debt it secures is gone |
| Take emergency micro-credit | Lender desk | amount | capped; high interest shown as a daily cost |
| Repay debt | Finance desk | account, amount | debt and cash down; a cleared covenant unlocks |
| Sell a pledged asset | Equipment/markets | asset | blocked with the lien reason and the release path |
| Read the terminal check | Integrity desk | - | the bankruptcy reason and the threshold, or "not at risk" |

- **Control specificity:** the credit request form is a product select, an amount number with a stepper, and a term select; the pledge form is an asset picker showing each asset's eligible borrowing base, not a text id.
- **Bounds, units and defaults:** the amount is bounded by the product's minimum and the remaining capacity, carries a dollar unit chip, and defaults to the smallest useful draw; the repayment amount defaults to the full outstanding balance with a "pay all" shortcut.
- **Picker over id:** every account, asset and covenant is chosen by its human name ("Operating line - 4.5% APR"), never by an account id.

## Screens and panels

- **Headroom strip:** cash, next due, covenant state (ok / watch / breach), runway in days, each with a source label.
- **Payable wall:** a timeline of obligations (payroll, term loans, tax, lease, insurance) with overdue items pinned at the top.
- **Cash-flow forecast:** the projected balance curve with the first negative day highlighted and every assumption listed under it, labeled as an estimate.
- **Credit decision card:** the decision, each rating signal with its value, the denial reason, and the change that would flip it.
- **Covenant detail:** the metric, the trigger, the current value, the headroom, and the remedy with its cost.
- **Collateral list:** each asset, its lien, the debt it secures, and the release condition.
- **Distress summary:** overdraft days, interest accrued by type, emergency-loan count against the cap.
- **Settlement ticket:** the Night pass in order, each posting once, with a reconcile check to the ledger.
- **Empty state:** "No debt yet. The lender desk opens when you take your first loan."

## Feedback and consequences

- **Before commitment:** every draw previews interest, the covenant effect and the runway delta; a pledge previews which future sale it would block.
- **After commitment:** the Night ticket posts items once and the headroom strip updates; a covenant breach names the remedy.
- **Warnings:** watch-level covenant, an approaching due date, an overdraft that has persisted more than a day - each with a next action.
- **Never hide:** an FSA fallback that was used, an estimate inside the cash-flow curve, or a terminal refusal - all are labeled or surfaced with a reason.
- **In-dialog receipt:** a draw or repayment keeps a receipt in the dialog - cash before and after, debt before and after, the interest that will accrue per day, the covenant headroom change - until dismissed, with a link to the Night ticket it will appear on.
- **Deal visible before commitment:** the confirm button sits under a deal block showing cash before -> after, the new debt balance, the covenant effect and the projected runway delta, each figure labelled settled or estimate.

## Progression and unlocks

- **Day 1:** cash, one expense and the payable wall, so the player sees an obligation before ever borrowing.
- **Early:** the operating line and the first covenant, taught with a small draw.
- **Mid:** term loans, collateral pledge and the emergency micro-credit cap.
- **Later:** refinance, FSA support, and the terminal path as a deliberately explored edge, with the liquidation priority and debt discharge shown when it happens.
- **Across years:** debt carries forward; the lender's view of the farm reflects the history.

## Failure and recovery

- "This loan was denied: the debt-to-asset ratio is over the product limit. Repay the operating line or pledge an eligible asset." -> the two actions.
- "This covenant is in breach. Remedy by day 120: pay down $X or renegotiate." -> the remedy action.
- "You cannot sell this machine: it secures a term loan. Release the lien first." -> the release path.
- "Emergency credit is capped at $Y. You have used $Z." -> the cap and the alternatives.
- "The farm is insolvent: liabilities exceed assets after liquidation. The run ends here." -> the reason, the liquidation priority and what was discharged, in plain words.
- Every refusal keeps the form and offers the enabling action.

## Workers and automation

Payroll and workers' compensation are posted obligations on the wall, and a missed payroll appears as its own overdue item with its consequence, so the player never has to infer why a crew is unhappy from a hidden total.

## Accessibility and comfort

- Keyboard path through the wall, the forecast and the credit card; focus returns after a refusal.
- Status is icon + text + color: ok, watch, breach, terminal.
- Currency in tabular figures with the cents shown where they post; percentages carry their basis.
- Estimates (the forecast curve) are visually distinct from settled values (the ledger).
- Reduced motion: no shaking ledger rows; a breach simply highlights once with text.
- Keyboard path through the payable wall (each obligation is a focusable row), the forecast and the credit card; Escape closes the credit dialog with a discard guard only when an amount was typed, and focus returns to the Lender desk button.
- At 360 px the headroom strip wraps into labelled rows instead of squeezing five numbers on one line, the payable wall scrolls vertically only, and the draw dialog's amount field and confirm are reachable without horizontal overflow; axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** a loan has principal, interest and a due date; cash is not the same as profit.
- **Likely misconception:** that more borrowing is more money. The correction: the desk shows the interest and the covenant cost of each draw beside the cash it adds.
- **First success:** read the payable wall, see the shortfall day, and repay or renegotiate before it arrives.
- **Teaching order:** payable wall -> cash-flow forecast -> operating line -> covenant -> collateral -> distress/emergency debt -> terminal path.
- **Safe practice:** Practice mode with a small line; every draw is previewed and every repayment is reversible advice, not a trap.

## Usability risks

- **NAV is read as resale value** - prevention: the NAV basis is labeled and the breakdown lists each bucket; recovery: the lender's liquidation view is shown separately.
- **A lien block is mistaken for a bug** - prevention: the blocked card names the lien, the debt and the release tool; recovery: one click to the release action.
- **An estimate is mistaken for a posted number** - prevention: the forecast is styled differently and labeled; recovery: the settlement ticket reconciles to the ledger.
- **Emergency debt is read as cheap** - prevention: the daily interest cost is shown, not just the principal; recovery: the distress summary shows the total cost so far.
- **A missing covenant value reads as zero headroom** - prevention: an unpublished metric shows "not published" with the source it would come from, never 0; recovery: the covenant card links to the settlement ticket once it posts.
- **The draw dialog traps the player at the terminal edge** - prevention: the terminal card's dialog always offers Escape, a close button and a "view the season report" secondary; recovery: focus returns to the Integrity desk.

## Emotional experience and pacing

- **Before:** alertness, a little pressure.
- **During:** deliberate care while reading a covenant or a forecast, with the honest temptation of one more draw.
- **After:** relief after a repayment clears the breach, or resolve after a terminal ticket that explained itself.
- **Peak and ending:** the peak is surviving a due date that looked fatal; the ending is either a cleared season or an honest insolvency screen that teaches rather than punishes. Remove shame from the terminal screen - it should read as information.

## Juice and feedback moments

- **Payment posts** (level 2): the cash and debt rows settle together and the delta reads once; reduced motion: final values; sound: one soft ledger click, opt-in.
- **Covenant clears** (level 3): the watch badge returns to ok and the headroom number grows, once; reduced motion: static badge; sound: quiet completion, opt-in.
- **Terminal check fires** (level 3): the screen slows, the reason and the liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.
- **Shortfall day appears on the forecast** (level 1): the day is marked with a text label, no animation; sound: none.

## Open questions

- How much accounting must a student know before the lender desk teaches rather than terrifies?
- Should the finance desk lead with cash flow or with NAV for a first-year student?
- Is the terminal screen a teaching moment, an ending, or a place to restart with context?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A credit denial names each failing signal and the change that would flip it.
- [ ] The payable wall and the forecast show the shortfall before it arrives, with estimates labeled.
- [ ] Interest and penalties post exactly once per Night and reconcile to the ledger.
- [ ] A lien is visible on the asset and on any blocked sale, with the release path.
- [ ] The bankruptcy reason is identical in the refusal, the snapshot and the score.
- [ ] A repayment that clears a covenant is shown clearing it.
- [ ] No raw tool name, JSON or account id appears on the Lender or Finance desk; products, assets and covenants are picked by human name.
- [ ] Every money field is bounded, dollar-labelled and defaulted (full repayment pre-filled), and an unpublished number reads "not published", never zero.
- [ ] A draw's deal block (cash before/after, new debt, covenant effect, runway delta) is visible before the confirm, and the receipt repeats it after.
- [ ] The forecast stays visually distinct from settled ledger values, and each assumption is listed under the curve.
- [ ] The credit and terminal dialogs are keyboard-complete with Escape and focus return, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Credit decisions, covenant math, borrowing base and the bankruptcy threshold are engine authority; the UI displays them.
- Night settlement ordering and the once-only posting are dispatcher and finance-system behavior; the UI shows the ticket.
- Liquidation priority and debt discharge are FSA/engine settlement; the UI explains the outcome in plain words.
- Any number the engine does not publish stays an honest unavailable state, never a UI guess.
