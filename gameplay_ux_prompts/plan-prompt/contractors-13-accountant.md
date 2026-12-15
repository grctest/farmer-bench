# Accountant - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-13-accountant.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The lender wants a clean package and the tax desk is full of choices you half understand. You hire an accountant once - a real professional with a real fee and a five-day wait - and get back a filing, a depreciation election and a cash-flow projection you can put in front of the bank.

## Goals

- Let the player engage an accountant for a tax filing, a depreciation election and a lender-ready cash-flow projection.
- Make the wait and the deadline real: a five-day reply against the lender's day 1-30 review window.
- Teach the trade-off between §179 immediate deduction, bonus depreciation and MACRS without requiring tax-code knowledge.
- Keep the fee honest: $200 posts once, duplicate requests don't double-bill, and a late or stale engagement has consequences.
- Show the projection as a document that actually feeds the lender package.

## Where it appears

- **Guided Farm:** Finance -> Professionals -> Accountant; tax desk with election cards; lender package checklist row "Accountant projection"; pending-engagement card with a day countdown; engagement report.
- **Manual:** request_consultation form (specialist: accountant, topic: finance); tax election form; lender package filing; professional-fee ledger line.
- **AI cockpit:** the trace shows the agent checking cash and the lender window, requesting the consult, waiting five days, applying an election and filing the package. A decision line explains the timing choice.

## Core loop

1. **Notice** - a deadline card: "Lender review window closes in 8 days" and "Tax election due".
2. **Plan** - open the accountant panel: fee $200, 5-day reply, what documents it needs, and what you'll get.
3. **Engage** - confirm the request before the window gets tight; the reply day is shown on a calendar.
4. **Receive** - after five nights, read the engagement report: filing summary, election comparison and projection.
5. **Apply and file** - choose §179, bonus or MACRS with a side-by-side impact, attach the projection to the lender package, and file before the deadline.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open accountant | Finance -> Professionals | - | Fee, lag, deliverables, deadline |
| Request engagement | Panel | Brief, documents, request key | Charges $200; queues a 5-day reply |
| Track reply | Engagement card | - | Reply day, documents received, status |
| Read report | Reply card | - | Filing note, election options, projection |
| Compare elections | Tax desk | Asset, basis, years | Side-by-side tax now vs later |
| Apply election | Election card | Election | Persists the choice; updates projection |
| Attach to lender package | Lender desk | Projection | Package row becomes complete |
| File taxes | Tax desk | Confirm | Filing recorded before the deadline |
| Cancel engagement | Engagement card | Confirmation | Fee outcome and standing stated |
| Compare elections | Tax desk | Asset picker by name and basis, never an id; basis prefilled from the asset; years: integer 1-39 defaulted per asset class | §179 / bonus / MACRS cards show immediate deduction, future depreciation and a dollar effect labelled "estimate"; the accountant's hint is labelled "advice", not a default |

## Screens and panels

- **Accountant panel:** "$200 - replies in 5 days - finance specialist", a short list of deliverables, and a deadline ribbon that turns amber inside the lender window.
- **Engagement composer:** what the accountant will read (books, inventory, asset basis), a brief box, and a duplicate-request warning if one is already pending.
- **Engagement tracker:** day-by-day progress (requested -> 1 of 5 -> ... -> ready), a locked fee line, and a "reply arrives on Day X" label.
- **Tax desk:** asset list with basis, and three election cards (§179, bonus, MACRS) showing immediate deduction, future depreciation, and an estimated tax effect in dollars. A "recommended for this asset" hint comes from the accountant's advice, clearly labelled as advice.
- **Projection document:** a one-page cash-flow chart and table, with a "prepared by accountant" stamp, an accuracy note and an "Attach to lender package" action.
- **Lender package row:** "Accountant cash-flow projection: pending / ready / attached / stale".

## Feedback and consequences

- **Before committing:** fee, reply day, documents needed and the deadline it must beat. If the reply would arrive after the deadline, a blunt warning: "This will arrive after the lender window closes."
- **After committing:** a journal line for the fee and an engagement card; the fee is not charged again when the reply lands.
- **At reply:** the report opens with a summary and the projection is available.
- **Election application:** the tax desk shows the new choice and the updated projection.
- **Too late:** the projection is marked stale and the lender package shows what is missing.
- Duplicate requests are deduped by request key and show "Already requested - reply on Day X".
- **In-dialog receipt:** the engagement receipt states the $200 fee, the reply day, the documents received and what will arrive; applying an election ends with its own receipt (choice, tax now vs later, projection redrawn). Both stay until dismissed; a duplicate request shows "Already requested - reply on Day X" instead of a second receipt.
- The engagement shows the deal before Confirm as one block (fee, reply day, lender deadline, whether it arrives in time), and the election cards show tax now vs later before Apply.

## Progression and unlocks

- Unlocks when the lender relationship opens or the first tax season arrives.
- First task: engage once, apply one election, attach the projection.
- Later layers: multi-asset elections, second-year engagements with fresh basis, and planning the five-day lag around filing deadlines.
- Complexity grows with the asset portfolio, not with opaque tax jargon.

## Failure and recovery

- **Insufficient cash:** show the shortfall and the fee; suggest selling grain or waiting.
- **Duplicate request:** dedupe notice, no second charge.
- **Too late:** "The reply arrives on Day 32, after the lender's Day 30 window. File as incomplete (80% limit) or wait for next year." with both options.
- **Wrong phase / expired window:** specific copy and the next valid action.
- **Failed reply:** the fee outcome is stated and the engagement can be retried.
- Cancellation is non-destructive and states the fee and standing outcome before confirming.

## Workers and automation

- The accountant is a counterparty; standing is shown in the panel and Records directory.
- No crew or machine is bound - the panel says so, so students don't look for a worker assignment.
- The plan queue can chain "engage -> apply election -> attach projection" with a preview of the reply day.
- In AI mode the agent may time and apply the engagement; the cockpit shows the deadline math behind the decision.

## Accessibility and comfort

- Election cards use plain-language titles with the tax term in a subtitle ("Deduct now (§179)").
- The projection chart has a data-table alternative and a text summary.
- Deadline countdowns are text plus a progress bar, with an announced warning at 5 days.
- Money in dollars; percentages labelled "tax rate" or "premium".
- The engagement tracker is a real list for screen readers, not a spinner.
- Forms keep the required documents first and collapse optional notes.
- At 360 px the three election cards stack in one column with no horizontal overflow, and the projection table scrolls inside its own labelled region rather than the page.
- Axe is clean for serious/critical; the deadline warning is visible text as well as the ribbon, and card names match their visible titles ("Deduct now (§179)").

## Player mental model and learnability

- **Prerequisites:** the student knows the lender has a review window and that tax has deadlines, even without tax-code knowledge.
- **Likely misconception:** "the accountant files instantly." The five-day reply must beat the lender window, and the panel shows the reply day on a calendar.
- **First success:** engage once, wait five days, apply one election, and attach the projection to the lender package.
- **Teaching order:** the deadline, the fee and lag, the election trade-off, then the projection as a document.
- **Safe practice:** the election comparison is a preview until applied, so a student can compare §179, bonus and MACRS without committing.

## Usability risks

- **Engaging too late for the lender window** - prevention: a blunt warning if the reply would arrive after day 30; recovery: the options are filing incomplete at the 80% limit or waiting, with both explained.
- **Double-billing a duplicate request** - prevention: the composer warns when an engagement is pending and dedupes by request key; recovery: "Already requested - reply on Day X" with no second charge.
- **Choosing an election without understanding the trade-off** - prevention: each card shows immediate deduction, future depreciation and a dollar tax effect in plain titles; recovery: the projection updates after applying and can be revised.
- **Treating a stale projection as lender-ready** - prevention: the package row shows pending / ready / attached / stale; recovery: a stale projection is flagged in the package with what is missing.
- **An estimated tax effect read as a filed number** - prevention: every dollar effect on a card carries the "estimate" label and the projection carries its accuracy note; recovery: the applied election's receipt shows what actually posted.
- **A disabled Apply with no reason** - prevention: a blocked election says why (documents missing, engagement pending) on the card itself; recovery: the engagement card links to the fix.

## Emotional experience and pacing

- **Before:** pressure - the lender wants a clean package and the tax desk is full of choices.
- **During:** patient planning around a five-day wait that cannot be rushed.
- **After:** confidence when the projection is stamped and attached before the deadline.
- **Peak and ending:** the election comparison resolving into a choice is the peak; the attached projection in the lender package is the ending. Remove the feeling that the fee buys an instant answer.

## Juice and feedback moments

- **Engagement tracker advances** (level 1): day-by-day progress ("1 of 5") with the reply day fixed; reduced motion: same list; sound: none.
- **Report arrives** (level 2): the reply card opens with a filing summary and the projection document; reduced motion: static card; sound: soft chime, opt-in.
- **Election applied** (level 2): the tax desk shows the new choice and the projection redraws; reduced motion: final numbers; sound: stamp click, opt-in.
- **Package row attached** (level 2): the lender checklist row fills to complete; reduced motion: instant fill; sound: none.

## Open questions

- Can a student explain why a lower immediate deduction might still be right for an asset?
- Is the five-day lag best taught by a calendar or by a countdown on the engagement card?
- Should a late engagement be allowed at all, or does the warning need to be a hard stop?

## Acceptance criteria

- [ ] A student can engage the accountant, wait the five days, apply an election and attach the projection to the lender package.
- [ ] The fee posts once; a duplicate request does not double-bill.
- [ ] The reply day and the lender deadline are visible before committing.
- [ ] A late engagement is warned about, and a stale projection is marked in the package.
- [ ] Election cards explain the trade-off in plain language with dollar impacts.
- [ ] The projection is inspectable as a document and as a table.
- [ ] Failed or cancelled engagements leave cash and NAV intact.
- [ ] No hidden machine, worker, field or herd dependency is implied.
- [ ] The engagement and election receipts stay in-dialog until dismissed, and a duplicate request is deduped with no second charge.
- [ ] The reply day and the lender deadline sit side by side before Confirm, and a late reply is warned, not discovered.
- [ ] Election inputs are bounded, unit-labelled and defaulted from the asset; every dollar effect is labelled an estimate and the hint is labelled advice.
- [ ] The projection is readable as a document and as a data table at 360 px with no page overflow, targets meet 44 px, and every card is keyboard reachable.
- [ ] Axe is clean for serious/critical, card names match visible titles, and a test names the five-day lag and the no-double-bill rule.

## Core dependencies (out of scope)

- The full tax code, depreciation rules, lender credit mechanics and how strongly an accountant's accuracy/bias draw degrades a filing are engine-owned. The UX translates the outcome, not the code.
- Whether a projection is required versus optional for the lender package is a core credit rule; the UI reflects it.
- A named accounting firm identity and portrait would be catalog content, not gameplay logic.
