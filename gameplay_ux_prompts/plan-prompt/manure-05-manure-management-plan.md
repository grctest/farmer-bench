# Manure management plan - gameplay UX prompt

> Adapted from `prompts/plan-prompt/manure-05-manure-management-plan.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the farmer with the binder. The inspector is coming, and you have every page in order: the plan, the fees, the records for five years back. It is not glamorous, but keeping the farm legal is its own quiet win - and a clean file means no surprise penalties at the worst possible time.

## Goals

- Make MMP status unambiguous at a glance: required or exempt, and why.
- Show the animal-unit meter toward the 500-AU threshold so the player sees it coming.
- Teach the money: a filing fee at the start, an annual fee that scales from a minimum to a cap, and a 10% late penalty.
- Make record retention concrete: five years of plans, applications and receipts in one vault.
- Turn deadlines into a calendar with a next action, never a silent notice.
- Keep it readable for a student: a compliance binder, not a tax form.

## Where it appears

- **Guided Farm:** a Compliance card in the Manure hub; a milestone suggestion "Your herd is nearing the MMP threshold"; an inbox card for filing and payment deadlines.
- **Manual:** More Tools index > Manure > MMP (view status, file, pay, upload records); Records directory > Compliance > MMP.
- **AI cockpit:** the model's filing and payment calls, and the penalty or clean-status outcome.

## Core loop

1. **Notice** the animal-unit meter and the status chip.
2. **Read** what is required: plan, filing, annual update, fee.
3. **File** the plan before the deadline - with the form pre-filled from the herd and storage.
4. **Pay** the annual fee and watch the receipt post.
5. **Keep** records in the vault through their five-year life.
6. **Review** next year, and handle any construction-review notice.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View MMP status | Compliance card | - | Required or exempt, with reasons and AU count |
| Prepare plan | Compliance > Plan | Herd, storage, fields | Draft plan from current state |
| File plan | Compliance > File | Form | Filing accepted or rejected with reason |
| Pay annual fee | Compliance > Fees | - | Fee posted; receipt saved |
| Update plan | Compliance > Plan | Changed fields | Annual update filed |
| View records | Compliance > Vault | Year filter | Five years of retained documents |
| Respond to notice | Inbox notice | Report | Notice resolved or escalated |

- **Control specificity:** the filing form is pre-filled from the herd and storage and every editable field is bounded and unit-labelled (animal units as a whole number, acres in ac, dates in the game's day format); the year filter on the vault is a bounded range, defaulting to the current retention window.
- **Picker over id:** the plan, storage and documents are picked from the farm's own records with a label and year ("2024 annual update - filed day 210"), never typed as a receipt id.

## Screens and panels

- **Status card:** a big chip - "MMP required" or "SAFO exempt" - with the animal-unit count, the threshold meter, and one sentence of why.
- **Fee panel:** initial filing fee, estimated annual fee with its minimum and cap, and the late penalty as a percentage.
- **Deadline calendar:** filing, annual update, fee due, and any construction-review date, each with days remaining.
- **Records vault:** rows by year with plan, application, receipt and inspection documents; a retention badge counting down to release.
- **Notice card:** the notice type, the date, what it asks for, and the filing action it maps to.
- **Empty state:** "No MMP yet. It becomes required as the herd grows - the meter shows how close you are."

## Feedback and consequences

- **Before filing:** the fee, the deadline, and what happens if it is late.
- **After filing:** a confirmation with a receipt id in the journal and vault.
- **Warnings:** threshold crossed, filing due, fee due, penalty applied, records approaching release.
- **Positive feedback:** an on-time year shows a green "Compliant - next update in 300 days" with the saved penalty as a labelled avoided cost.
- **In-dialog receipt:** after filing or paying, the dialog keeps a receipt - what was filed, the fee charged, the receipt id and the new next deadline - with "View in vault" and "Done".
- **Deal visible before commitment:** the filing dialog shows the fee (with the minimum and cap range), the deadline and the 10% late penalty that applies if filed after it, before the player confirms; the annual fee is labelled an estimate until the receipt settles it.

## Progression and unlocks

- Appears as the herd approaches 500 animal units, with a tutorial chain: understand -> prepare -> file -> pay.
- Later: annual cadence, construction-review filings at herd expansion, and a compliance streak that tracks on-time years.

## Failure and recovery

- "The MMP filing is late; a 10% penalty was added to the fee." -> "File now" and "Pay fee".
- "The annual update is missing for this year." -> "Prepare update".
- "The records vault is missing a receipt from two years ago." -> "Search the vault" or "Request a copy".
- "Construction reached 1,000 animal units; a construction review is required." -> "File the report".
- A rejected filing posts nothing and keeps the draft.

## Workers and automation

- Filing can be done by a consultant character; the crew panel shows the task and cost.
- Reminder automation can pin deadlines to the plan queue, but the player signs.
- AI mode: the cockpit compares the model's filing timing and fee decisions with the player's.

## Accessibility and comfort

- Status uses a word chip plus icon, not color alone.
- The animal-unit meter has a numeric value and threshold label.
- Money and dates are tabular and written out.
- The vault is a keyboard-navigable table with a caption.
- Reduced motion stops the meter animation.
- Keyboard path: the compliance card opens the MMP panel with focus on the status chip, the vault is a table reachable by arrow keys, and the filing dialog closes on Escape with a discard guard that keeps the draft.
- At 360 px the status chip, the AU meter, the fee panel and the deadline calendar stack in one column with no horizontal overflow, filing and payment buttons stay at least 44 px, and the vault table scrolls inside its own region rather than pushing the page wide; the meter's accessible name includes the AU count and the 500 threshold.

## Player mental model and learnability

- **Prerequisites:** the student has livestock or stored manure and has seen a deadline or fee in the game.
- **Likely misconception:** the MMP is paperwork with no gameplay. The status card pairs the animal-unit meter with the fee and the penalty, so the binder is money and deadlines.
- **First success:** read the status chip, prepare the plan from herd and storage, file it, and see a receipt in the vault.
- **Teaching order:** status and why, the AU meter, preparing, filing, paying, then the five-year vault.
- **Safe practice:** a rejected filing posts nothing and keeps the draft, so the form can be fixed and refiled.

## Usability risks

- **Assuming exemption is permanent** - prevention: the AU meter shows progress toward 500 units with the threshold labelled; recovery: crossing the threshold triggers the milestone suggestion and the prepare action.
- **Misreading the annual fee as fixed** - prevention: the fee panel shows the minimum, the cap and the scaling note; recovery: the receipt itemizes what was charged.
- **Missing a deadline** - prevention: the deadline calendar lists filing, update and fee dates with days remaining; recovery: a late filing shows the 10% penalty and "File now".
- **Losing a document** - prevention: every filing and payment leaves a receipt in the vault; recovery: a missing record offers "Search the vault" or "Request a copy".
- **An estimated annual fee read as settled** - prevention: the fee panel marks the annual fee as an estimate with its minimum and cap, and only the receipt shows the charged amount; recovery: the receipt itemizes what was charged.
- **A missing document read as zero fee** - prevention: a year with no record reads "no record filed" rather than "$0", so absence is stated; recovery: the year row links to the filing action.
- **A filing dialog that traps the player** - prevention: Escape closes it, the draft survives a discard guard, and focus returns to the compliance card; recovery: "Resume draft" on the card.

## Emotional experience and pacing

- **Before:** mild dread of bureaucracy.
- **During:** calm order - the binder is in good shape, one page at a time.
- **After:** quiet pride at a compliant year and the avoided penalty shown as a labelled saving.
- **Peak and ending:** filing on time before the deadline is the peak; the green "Compliant - next update in 300 days" chip is the ending. Remove the sense of a tax form.

## Juice and feedback moments

- **Filing accepted** (level 1): the status chip flips to Filed and the receipt ID appears in the vault; reduced motion: instant chip change; sound: none.
- **Fee paid** (level 1): the fee line settles and the deadline clears; reduced motion: same; sound: none.
- **Threshold approaching** (level 1): the AU meter gains a "nearly there" caption, not a red alarm; reduced motion: same; sound: none.
- **Compliant year** (level 2): the green compliant chip with the avoided penalty as a labelled saving; reduced motion: static chip; sound: soft chime, opt-in.

## Open questions

- Does a student need to see the actual plan document, or is the pre-filled form enough?
- Is the avoided-penalty line motivating or confusing before the player has ever paid a penalty?
- Should the vault be organized by year or by document type for a five-year search?

## Acceptance criteria

- [ ] A student can see whether an MMP is required and why.
- [ ] The AU meter shows progress toward the threshold before it is crossed.
- [ ] The initial fee, annual fee range and late penalty are explained in plain language.
- [ ] Filing and paying each post once and leave a receipt in the vault.
- [ ] A missed deadline produces a specific penalty and a next action.
- [ ] Five-year record retention is visible per document.
- [ ] A construction-review notice has a filing action, not just a warning.
- [ ] No raw tool name, receipt id or storage id appears on the status card or the filing form; ids live only in the vault's detail.
- [ ] The filing fee, its min-max range and the late penalty are shown before filing, and the annual fee is labelled an estimate until the receipt settles it.
- [ ] Filing and paying each end in an in-dialog receipt with the fee charged and the next deadline.
- [ ] The 360 px panel stacks with no horizontal overflow and the vault table stays inside its own scroll region.

## Core dependencies (out of scope)

- The 500-AU threshold, fee minimum and cap, penalty percentage and retention years are engine constants.
- Whether the plan is required or the farm is exempt is a server-side determination.
- The Night posting of fees and penalties is server-side; the UI displays the settled figures.
- The calibrated-framework setting that disables synthetic-nitrogen threshold enforcement is engine configuration.
