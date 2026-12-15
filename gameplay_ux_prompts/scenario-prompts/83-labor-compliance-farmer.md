# Labour-compliance farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/83-labor-compliance-farmer.md`. Focus: the Guided Farm experience of running a paperwork-clean, penalty-free employer operation over a full season.

## Player fantasy

You are the employer whose paperwork is boring because it is done. The minimum-wage report is filed, the guest-worker plan is current, payroll clears before day seven, and the crew is covered. The fantasy is calm responsibility - the opposite of the dread of an envelope from a regulator - and the quiet pride of a year with no penalties and no injuries you could have prevented.

## Goals

- **See every obligation**: filings, due days, filed records, PPE stock, hazard factor, wages payable, payroll deadline and injury notices before they bite.
- **File on time**: the minimum-wage report and the guest-worker plan once per year, each with its own due day.
- **Handle follow-ups**: a late record gets one bounded follow-up charge, tracked by year, never duplicated daily.
- **Stock PPE**: respirators, gloves, goggles and hearing protection that measurably cut injury rolls.
- **Pay payroll**: wages, review withholding, workers' comp premium and penalties, before the seven-day deadline.
- **Understand scope**: what the full-working-age assumption covers and what it does not, with no invented exemptions.
- **Reconcile**: penalties, injuries and compliance costs against cash and NAV.

## Where it appears

- **Guided Farm:** the Employer desk with the obligations list, payroll card, PPE store and penalty ledger; the crew row's hazard and coverage chips; suggestion cards ("Minimum-wage report due in 3 days"); journal and inbox results.
- **Manual:** the compliance and labor tool groups (status, file, buy PPE, pay payroll, comp) with schema-driven forms - brief here.
- **AI cockpit:** the filing and payroll calls made, the penalty lines they produced, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the obligations list: a due date, an unfiled form, an empty PPE slot, a payroll deadline.
2. **Choose** the action: file, buy, pay, or schedule the work that pays for it.
3. **Confirm** after a preview of what it clears, the cost, and the penalty if it is late.
4. **See** the result: the due row closes, the receipt posts, the crew's hazard chip improves.
5. **Plan** the next cycle - the annual reset, the next payroll - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read status | Employer desk | - | Shows filings, due days, wages, payroll deadline, PPE and injury notices |
| File the minimum-wage report | Obligations list | Year | Marks it filed or posts the capped late penalty |
| File the guest-worker plan | Obligations list | Year | Marks it filed or posts the capped late penalty |
| Buy PPE | PPE store | Item, quantity | Posts cash and raises hazard coverage |
| Pay payroll | Payroll card | Amount, comp | Clears the deadline and posts wages, withholding and premium |
| Pay a partial amount | Payroll card | Amount | Reduces the balance; the remainder stays due |
| Set workers' comp | Payroll card | Coverage | Sets the premium and claim coverage |
| View a penalty | Penalty ledger | Line | Shows the source and whether it has been charged twice |
| Review the season | Season summary | - | Reconciles penalties, injuries and compliance costs to NAV |

- **Filing form controls:** the year is a select of open years (defaulted to the current one, with the due date shown beside it); each filing is its own form, so there is no free-text form name; the penalty if late is a read-only line in the form, not a hidden consequence.
- **Payroll controls:** the amount is a bounded number defaulted to the full balance, with a stepper and a "pay part" toggle that shows the remaining balance live; comp coverage is a select with the premium beside each option; withholding and premium are labelled line items, never folded into one total.
- **PPE store:** item is a picker with stock on hand, unit cost and what it covers; quantity is bounded by cash and shows the total before buy.

## Screens and panels

- **Obligations list:** one card per form with year, due date, countdown, status and the penalty if late - never a combined "compliance" blob.
- **Payroll card:** wages accrued, review withholding, comp premium, penalties, the due date, and a single "Pay" action with a receipt preview.
- **PPE store:** four items with stock, unit cost, the hazard each covers, and the crew members exposed without it.
- **Penalty ledger:** each line with its source (compliance pass or payroll pass), date and amount; duplicate charges appear as two linked lines, never one hidden sum.
- **Injury notice:** worker, cause, cost and the protective action that was missing.
- **Empty state:** "No employees yet. The Employer desk opens with your first hire; the first payroll is due seven days after wages accrue."

## Feedback and consequences

- **Before commitment:** what the filing covers, the due date, the penalty if late, and the payroll total including withholding and comp.
- **After commitment:** a receipt with each line, the cleared due date, and the journal entry.
- **Warnings:** due in 3 days, unfiled, penalty posted, comp claim, PPE empty.
- **Never hide:** a penalty, a duplicate charge, or the fact that paying late costs more than the wage itself.

- **In-dialog receipt:** a filing, PPE purchase or payroll payment ends with a receipt: the year filed, the cleared due date, wages, withholding, premium and penalty as separate lines, and the cash after - plus `Do another`; the penalty ledger gains the row on the same screen.
- **Deal before commitment:** the payroll preview shows amount owed, cash on hand, the seven-day deadline countdown and the late penalty rule together, before the Pay button - a partial payment shows the remainder that stays due.

## Progression and unlocks

- **New player:** one hire and the first payroll; the deadline is the first lesson.
- **Early:** the annual filings and the first PPE purchase.
- **Mid game:** a late filing and its bounded follow-up; a comp claim.
- **Later:** a full annual cycle with zero penalties and a clean season summary.

## Failure and recovery

- "The minimum-wage report is due in 3 days." -> File from the card; the penalty is stated.
- "Payroll is 2 days late. A penalty and workers' comp premium were posted." -> The receipt itemizes both.
- "This filing was charged once by the compliance pass and again by the payroll pass. Both lines are shown with their source." -> The player can see the whole cost and raise it; nothing is hidden.
- "PPE stock is empty; the crew's hazard factor rose." -> The store links to the item.
- "The guest-worker plan is annual; it resets on day 1." -> The card shows the next cycle.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- The crew's wages, injuries and reviews drive every number on this desk; the card shows totals and plain reasons, not rates the player must compute.
- Night passes post penalties and premiums; the morning ledger shows what was charged and why.
- No automation forgives a deadline or hides a penalty.

## Accessibility and comfort

- Dates are spelled out and countdowns are text ("due in 3 days"), never color alone.
- Money is tabular with units; withholding and premium are separate labeled lines.
- Forms are keyboard-complete with inline validation.
- The penalty ledger is a table with a source column, readable by screen reader.
- Reduced motion removes the receipt count-up; final values remain.
- 360 px: the obligations list, payroll card and penalty ledger stack to one column with no horizontal overflow; 44 px targets on File, Buy and Pay; axe has no serious/critical violations on the Employer desk and in the payroll dialog; the due chips' accessible names include the day count they visibly show ("Minimum-wage report, due in 3 days").

## Player mental model and learnability

- **Prerequisites:** the student knows an employer has recurring paperwork and a payday.
- **Likely misconception:** that filing once covers forever, or that payroll is just wages. The annual reset and the withholding/comp lines must be visible.
- **First success:** paying the first payroll on time and watching the due date clear.
- **Teaching order:** read status -> pay payroll -> file a report -> buy PPE -> handle a late follow-up.
- **Safe practice:** practice mode; filings are previewed and no penalty is charged without a confirmation.

## Usability risks

- **A deadline is missed silently** - prevention: countdown and calendar; recovery: file late and see the penalty.
- **A penalty is charged twice** - prevention: the ledger shows each source and links duplicates; recovery: a dispute card with the evidence.
- **PPE is bought but not used** - prevention: coverage shows stocked versus assigned; recovery: assign it.
- **One filing is assumed to cover another** - prevention: each form has its own card and year.
- **An estimate is read as a posted penalty** - prevention: "estimated" versus "posted" labels; recovery: the ledger receipt.
- **The Pay button is disabled with no visible reason** (insufficient cash, nothing owed) - prevention: the reason is written under the button; recovery: the line links to the fix (sell a lot, adjust the amount).
- **A partial payment disappears from view** - prevention: the remainder stays on the payroll card with its own due countdown; recovery: pay the rest from the same card.
- **A due date with no year is read as this year** - prevention: every due date shows its year and source; recovery: the card repeats the annual reset date.

## Emotional experience and pacing

- **Before:** mild anxiety about the mailbox.
- **During:** the order of a checklist being cleared one line at a time.
- **After:** relief when payroll clears; a sting when a penalty lands.
- **Peak and ending:** the peak is a full annual cycle with no penalties; the ending is the season summary. Remove the feeling of arbitrary punishment: every charge names its cause.

## Juice and feedback moments

- **Payroll clears** (level 2): the due chip turns to "paid" and the cash and liability rows settle together; reduced motion: final rows; sound: a soft ledger click, opt-in.
- **Filing accepted** (level 2): the form card stamps "filed" and the countdown disappears; reduced motion: static stamp; sound: none.
- **Penalty-free year** (level 3): the season summary shows a zero-penalty line and the compliance badge fills; reduced motion: static badge; sound: one warm tone, opt-in.

## Open questions

- How much payroll math should the player see versus a plain total?
- Should penalties be punitive or primarily teachable?
- How do we make compliance satisfying without making it the whole game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each annual filing is unique per year and shows its due date and penalty.
- [ ] A late filing posts a capped penalty immediately, and the follow-up is charged once.
- [ ] PPE stock is visible and changes the crew's hazard factor.
- [ ] Payroll shows the seven-day deadline, withholding and comp premium before payment.
- [ ] If a penalty is charged by two passes, both lines are visible with their sources.
- [ ] The season summary reconciles penalties, injuries and compliance costs to cash and NAV.
- [ ] No raw tool name, JSON or worker id appears on the Employer desk; forms read by their name and year and workers by name.
- [ ] Filing year, payroll amount and PPE quantity are bounded, unit-labelled and defaulted (full balance, current year, one item).
- [ ] The payroll preview shows owed, cash on hand, deadline countdown and the late penalty beside the amount field, and wages, withholding and premium as separate lines.
- [ ] Every filing, purchase and payment ends in an in-dialog receipt with `Do another`, and the penalty ledger gains the row on the same screen.
- [ ] A partial payment leaves a visible remainder with its due date; nothing is charged twice without both lines shown.
- [ ] The desk and payroll dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a late filing posts one capped penalty, and a payroll paid in two parts posts two receipts summing to the balance.

## Core dependencies (out of scope)

- Filing requirements, due days, penalty caps and follow-up charges are engine rules.
- Payroll settlement, workers' comp premiums and claims are engine/Night truth.
- PPE hazard factors and injury rolls are engine models; the UI shows their inputs and results.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
