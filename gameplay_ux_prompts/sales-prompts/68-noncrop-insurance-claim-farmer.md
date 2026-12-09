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

## Acceptance criteria

- [ ] A student can buy a policy and file a claim without reading JSON or a tool name.
- [ ] The coinsurance rule is explained with the expected payout fraction before a loss.
- [ ] The 30-day notice deadline is visible from the damage event onward.
- [ ] The payout is bounded by the event and never by a player-entered loss amount.
- [ ] A duplicate claim is refused and the existing claim is shown.
- [ ] The indemnity appears in the journal/inbox exactly once.
- [ ] A late or denied claim is explained with the next available action.

## Core dependencies (out of scope)

- The coinsurance requirement, penalty formula, notice window and payout math are engine calibration.
- Event magnitude pricing comes from the event system.
- Policy encoding/decoding and premium rates are engine rules.
- Night posting of the indemnity is a finance-system behavior.
