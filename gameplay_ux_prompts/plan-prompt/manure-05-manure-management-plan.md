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

## Acceptance criteria

- [ ] A student can see whether an MMP is required and why.
- [ ] The AU meter shows progress toward the threshold before it is crossed.
- [ ] The initial fee, annual fee range and late penalty are explained in plain language.
- [ ] Filing and paying each post once and leave a receipt in the vault.
- [ ] A missed deadline produces a specific penalty and a next action.
- [ ] Five-year record retention is visible per document.
- [ ] A construction-review notice has a filing action, not just a warning.

## Core dependencies (out of scope)

- The 500-AU threshold, fee minimum and cap, penalty percentage and retention years are engine constants.
- Whether the plan is required or the farm is exempt is a server-side determination.
- The Night posting of fees and penalties is server-side; the UI displays the settled figures.
- The calibrated-framework setting that disables synthetic-nitrogen threshold enforcement is engine configuration.
