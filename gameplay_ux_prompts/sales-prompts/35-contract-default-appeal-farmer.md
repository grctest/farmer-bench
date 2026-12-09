# Contract default and appeal - gameplay UX prompt

> Adapted from `prompts/sales-prompts/35-contract-default-appeal-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

When a buyer breaks their word, you feel it - a smaller cheque, a longer wait, a name on the blacklist - and when you have the evidence, you fight the default and win your standing back.

## Goals

- Make a buyer default legible: what was promised, what arrived, what was deducted and why.
- Show the two costs of a default: the haircut on the collection and the delay before cash lands.
- Make the blacklist marker visible and its effect on future offers obvious.
- Give the appeal a real gate: evidence is required, and the outcome changes state.
- Keep the history: the player can see the default, the appeal attempts and the resolution.

## Where it appears

- **Guided Farm:** the Receivables card with a default banner; a Default detail screen; an Appeal dialog; the buyer card's marker.
- **Manual:** the collections list, the default record panel and the appeal form with evidence fields.
- **AI cockpit:** the model's collection check, default recording and appeal attempt with the gate result.

## Core loop

1. **Notice** a receivable past due or a default banner on a contract.
2. **Inspect** the default: buyer, amount promised, amount recovered, haircut, delay and marker.
3. **Decide** to appeal or move on.
4. **Appeal** with evidence attached; the dialog lists exactly what the gate requires.
5. **See** the outcome: marker cleared and standing restored, or appeal refused with the missing evidence listed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect default | Receivable card > Details | - | Amounts, haircut, delay and marker |
| Record default | Contract card > Record | Evidence | Creates the marker and collection outcome |
| File appeal | Default details > Appeal | Claim reason, evidence | Gate check; clears or refuses |
| Track collection | Receivables | - | Shows expected payment date and amount |
| Filter buyers | Buyer directory | Exclude blacklisted | Hides affected buyers |

## Screens and panels

- **Receivable card:** promised amount, recovered amount, due date, revised date, and a haircut line.
- **Default details:** a timeline - contract, due day, default day, collection, appeal.
- **Appeal dialog:** a checklist of required evidence, an attachment area, a preview of what clearing the marker would change, and a warning that evidence is mandatory.
- **Buyer card marker:** "Default on day 210 - appeal open/cleared" with a link.
- **Empty state:** "No receivables. Deliver a contract to collect."

## Feedback and consequences

- **Before an appeal:** what evidence is required, what clearing would restore, and what it would not.
- **After an appeal:** marker status, standing change, cash change (if any), and a receipt.
- **Warnings:** "Without evidence the appeal will be refused", "This buyer is blacklisted until the marker clears", "The haircut is permanent even if the appeal succeeds" (if that is the rule - the UI must state exactly what the appeal can and cannot restore).

## Progression and unlocks

- **New player:** receivables are simple IOUs; no default until later.
- **Mid game:** the first default with the haircut and delay.
- **Later:** appeals, evidence gathering and buyer history.

## Failure and recovery

- "The appeal was refused: evidence missing." -> the checklist highlights what is missing with a "find document" link.
- "The marker remains; the buyer is still blacklisted." -> other buyer options.
- "The collection was already reduced; the appeal cannot restore the haircut." -> the receipt states what was and was not restored.
- Every refusal keeps the previous attempt visible in the timeline.

## Workers and automation

- Chasing collections is a chore; a bookkeeper can surface overdue receivables and gather documents.
- Automation never files an appeal without the player approving the evidence.
- In AI mode the cockpit shows the model's appeal attempt and why it was accepted or refused.

## Accessibility and comfort

- Keyboard path: Receivables > default > Appeal > evidence > submit.
- The evidence checklist uses check/cross with words.
- Amounts and dates are tabular; the timeline is a readable list.
- The appeal outcome is announced with text, not a color flash.
- Reduced motion disables the stamp animation.

## Acceptance criteria

- [ ] A default shows the promised amount, recovered amount, haircut and delay.
- [ ] The blacklist marker is visible on the buyer and explains its effect.
- [ ] The appeal dialog lists the required evidence before submission.
- [ ] An appeal without evidence is refused with the missing items named.
- [ ] An appeal with evidence changes the marker and the related state, and the receipt says what changed.
- [ ] The player can always see whether a buyer is blacklisted before contracting.
- [ ] The default history stays inspectable after resolution.
- [ ] The result appears in the journal and inbox and links to the receivable and buyer.

## Core dependencies (out of scope)

- Haircut percentage, collection delay, recovery rate and appeal evidence rules are engine calibration.
- Default probability and buyer behavior come from the reputation and contract systems.
- What an appeal legally restores is engine policy; the UI must describe it exactly.
