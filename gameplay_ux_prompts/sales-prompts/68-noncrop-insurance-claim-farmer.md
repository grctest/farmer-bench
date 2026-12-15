# Non-crop insurance claims - gameplay UX prompt

> Adapted from `prompts/sales-prompts/68-noncrop-insurance-claim-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

When a storm wrecks the grain bin or the barn roof peels back, your insurance should feel like real protection: a policy you can understand, a claim you can file in time, an adjuster who visits, and a payout that actually helps you rebuild - bounded by what you insured, not by what you wish you'd insured.

## Goals

- Make coverage understandable: sum insured, replacement value, coverage share and the coinsurance rule in plain language.
- Teach the 80% coinsurance lesson gently: a policy that under-insures pays less, and the meter shows why before a claim.
- Make the notice deadline visible: a 30-day countdown from the damage date, with reminders.
- Bound recovery honestly: the payout is capped by the priced event, never by a player-entered loss number.
- Guarantee one claim, one posting: no duplicate indemnity from refiling.

## Where it appears

- **Guided Farm:** an "Insurance" cabinet card, a Structure detail panel with a "Policy" tab, and claim reminders in the inbox after a damage event.
- **Manual:** More Tools > Money & Risk > Insurance (buy, file, view) with a schema-driven claim form.
- **AI cockpit:** a claims job view showing the policy read, the notice date, the adjuster step and the posted indemnity.

## Core loop

1. **Notice** damage: a storm hits a structure and the inbox shows the event and the claim window.
2. **Check** the policy: sum insured versus replacement, coverage share and the coinsurance meter.
3. **File** the claim within 30 days with the damage date and evidence.
4. **Wait** for the adjuster visit and see the payout preview.
5. **Receive** the indemnity and rebuild the structure.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy or change a policy | Insurance cabinet > "Add policy" | Structure, sum insured, coverage level | Encodes a policy and shows the premium |
| View policy status | Structure > Policy tab | - | Shows sum insured, coverage share, next notice day and premium |
| File a claim | Claim card > "File claim" | Damage date, description, documents | Starts the claim and stamps the notice day |
| Complete documents | Claim card > Documents | Adjuster report, photos | Moves the claim to ready for settlement |
| View payout preview | Claim card | - | Shows the bounded indemnity estimate |
| Appeal a denial | Claim result > "Appeal" | Evidence | Requests a review within the evidence window, when appeals are available |
| Pick a structure | Policy dialog > Structure | Picker of owned structures with replacement value; already-insured ones are disabled with the reason | Shows the current policy, if any |
| Set sum insured | Policy dialog > Sum insured | Currency field, $1,000 to replacement value, step $100, default 80% of replacement | Coinsurance meter and premium update live |
| Set damage date | File claim > Damage date | Date picker, default the damage event day and no later than today | Starts the 30-day countdown and refuses a date before the event |

## Screens and panels

- **Policy card:** structure name, sum insured, replacement value, coverage share bar, premium, policy status and the next notice day.
- **Coinsurance meter:** a two-marker bar - "you insured" versus "80% of replacement" - with a sentence: "At your coverage you would recover about 62% of a loss."
- **Claim wizard:** step 1 damage details, step 2 documents, step 3 adjuster, step 4 payout preview and confirm.
- **Notice countdown:** "File within 18 days of the damage date" with the exact date.
- **Claim history:** rows with date, structure, filed day, amount and status.
- **Empty state:** "No structures insured. Build a bin or barn, then add a policy."

## Feedback and consequences

- **Before commitment:** premium, coverage share, the coinsurance effect on a sample loss, and the notice deadline.
- **After commitment:** journal line ("Non-crop claim paid: bin roof, $8,400.00 - coinsurance 62.5%"), the claim status and the structure repair options.
- **Warnings:** "Notice window closes in 3 days", "Your coverage is 50% of replacement - the payout will be reduced", "A claim for this event already exists".
- **Never hide:** the coinsurance reduction, the event cap, or the deadline.
- **In-dialog receipt:** the claim wizard keeps its result - filed day, the payout with the coinsurance reduction itemized, and the structure repair options - with "View claim" and "Done".
- **The deal before commitment:** at the payout preview the dialog shows event loss, sum insured, coinsurance share and the indemnity, with cash before -> after; the indemnity is labelled "(estimate)" until the adjuster settles it.

## Progression and unlocks

- **New player:** the insurance cabinet appears after the first storage structure is built.
- **Mid game:** higher coverage levels and multiple structures unlock.
- **Later:** a broker offers bundle discounts and the AI cockpit adds a risk-coverage view.

## Failure and recovery

- "The notice window has closed. This claim cannot be paid." -> button "View policy options".
- "A claim for this event was already paid. Refiling won't pay twice." -> button "View claim history".
- "The adjuster hasn't visited yet." -> button "Schedule adjuster".
- A denied claim shows the reason and the evidence needed for an appeal, if appeals are available.

## Workers and automation

- The adjuster visit is a scheduled appointment; the player can see the day.
- A policy monitor can alert when coverage falls below the coinsurance requirement.
- AI mode: the cockpit shows the model's policy choice, filing date and payout.

## Accessibility and comfort

- Keyboard path from Insurance cabinet -> policy -> claim wizard -> confirm.
- Coverage uses a bar with numbers and a text sentence, not color alone.
- Dates are written out and deadlines are also announced in words.
- Forms keep labels above inputs and errors next to fields.
- Reduced motion disables the adjuster animation.
- At 360 px the coinsurance meter drops below its bar as two labelled rows (numbers and sentence) and the wizard steps stack; no horizontal overflow, and the stepper, document checkboxes and date field keep 44 px targets.
- Axe is clean of serious/critical findings on the policy tab and claim wizard, and the meter's accessible text matches the visible sentence ("At your coverage you would recover about 62% of a loss").

## Player mental model and learnability

- **Prerequisites:** the student owns a structure, knows what it would cost to replace, and has seen an insurance policy or premium.
- **Likely misconception:** insurance pays what the loss was worth. It pays a share bounded by the sum insured and the 80% coinsurance rule, so the coinsurance meter must show the payout fraction before a loss.
- **First success:** read the policy, file one claim after a storm, complete the adjuster report and receive the indemnity.
- **Teaching order:** read sum insured versus replacement, learn the coinsurance meter, file within 30 days, follow the adjuster, then read the payout.
- **Safe practice:** a guided policy on the starter bin and a walkthrough claim with the deadline visible.

## Usability risks

- **Missing the 30-day notice window** - prevention: the countdown starts at the damage event and appears in the inbox; recovery: after the window closes, the card explains and points to next year's policy options.
- **Under-insuring without realizing** - prevention: the coinsurance meter shows "you insured" versus "80% of replacement" with the expected payout share; recovery: the policy tab offers a coverage change before the next event.
- **Refiling the same event** - prevention: the claim card marks an existing claim for the event; recovery: the refusal shows the existing claim and pays nothing.
- **Expecting a player-entered loss number to set the payout** - prevention: the payout preview is bounded by the priced event; recovery: the settlement explains each reduction.
- **A coinsurance reduction that only appears after the claim** - prevention: the meter shows the payout share for a sample loss before any storm, and the payout preview itemizes the reduction; recovery: the settlement explains each cut and links to the coverage change.
- **The 30-day window expiring while documents are gathered** - prevention: the countdown sits on the claim card and in the inbox from the damage event, with days remaining; recovery: a closed window explains itself and points to next year's policy options instead of a dead end.

## Emotional experience and pacing

- **Before:** alarm at the storm damage, then a search for the policy.
- **During:** paperwork pressure - deadline, documents, adjuster.
- **After:** relief at the payout; honest frustration if coinsurance cut it down.
- **Peak and ending:** the adjuster's payout preview is the peak; the indemnity posting and the rebuild choice are the ending. Remove the feeling that the policy was a trap.

## Juice and feedback moments

- **Damage event** (level 1): the structure card shows the damage and the notice deadline starts; reduced motion: same; sound: none.
- **Coinsurance meter** (level 1): the two markers and the payout sentence update as coverage changes; reduced motion: same; sound: none.
- **Claim paid** (level 3): the indemnity posts and the structure's repair options appear; reduced motion: final amount and options; sound: approval stamp, opt-in.
- **Denied claim** (level 2): the reason and the appeal path appear in the claim history; reduced motion: static card; sound: none.

## Open questions

- Is a 30-day window generous enough in a game with seasons and skipped days?
- Should the game ever allow insuring after a loss is known, or is that exploit closed?
- Do students understand coinsurance better from the meter or from a sample-loss sentence?

## Acceptance criteria

- [ ] A student can buy a policy and file a claim without reading JSON or a tool name.
- [ ] The coinsurance rule is explained with the expected payout fraction before a loss.
- [ ] The 30-day notice deadline is visible from the damage event onward.
- [ ] The payout is bounded by the event and never by a player-entered loss amount.
- [ ] A duplicate claim is refused and the existing claim is shown.
- [ ] The indemnity appears in the journal/inbox exactly once.
- [ ] A late or denied claim is explained with the next available action.
- [ ] No raw tool name, JSON or policy id appears on the cabinet or claim wizard; structures are named and the claim is described by event.
- [ ] Every number is bounded and unit-labelled: sum insured is capped at replacement value, and the indemnity carries $ and an "(estimate)" tag until settlement.
- [ ] Current state sits beside the choice: the existing policy, the coverage share and the notice days left are visible while filing.
- [ ] The claim wizard ends in an in-dialog receipt that itemizes the payout and the coinsurance reduction.
- [ ] A 360 px render of the policy tab and claim wizard has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The coinsurance requirement, penalty formula, notice window and payout math are engine calibration.
- Event magnitude pricing comes from the event system.
- Policy encoding/decoding and premium rates are engine rules.
- Night posting of the indemnity is a finance-system behavior.
