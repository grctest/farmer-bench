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

- The appeal form uses specific controls: the receivable is prefilled from the default being inspected, the claim reason is a select of allowed reasons, and evidence is attached with a file picker per required item (a document picker, not a typed id), each item labelled with the document it expects.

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
- **In-dialog receipt:** the appeal verdict ends on a receipt stage inside the dialog - cleared or refused, standing change, cash change if any, marker state - with "View buyer" and "Close"; it stays until dismissed instead of stamping and vanishing.
- **Deal visible before commitment:** before submitting, the dialog previews what clearing the marker would change (offers restored, standing) and what it would not (the haircut), side by side with the evidence checklist.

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
- Keyboard path is complete: the evidence attachment per item is keyboard-operable, the checklist items are reachable in order, and Escape closes the appeal dialog with a discard guard when evidence is attached but unsubmitted.
- At 360 px the appeal dialog is a bottom sheet with the checklist and attachment rows stacking (item name, status, attach button) and a sticky Submit; the timeline is a single-column list with no horizontal overflow.
- Axe is clean (no serious/critical) on the default details screen and the appeal dialog, and each checklist status is announced as a word ("Provided", "Missing"), not by a colour dot.

## Player mental model and learnability

- **Prerequisites:** the student has a contract or receivable and knows a buyer can pay late.
- **Likely misconception:** an appeal makes the farmer whole. The haircut may be permanent, and the appeal may only clear the marker - the dialog must state exactly what it restores.
- **First success:** inspect a default timeline, file an appeal with one required document, and see the marker clear with a receipt saying what changed.
- **Teaching order:** receivable card, default timeline, haircut and delay, blacklist marker, evidence checklist, appeal outcome.
- **Safe practice:** early receivables pay on time; the first default arrives with the details screen and the appeal dialog previewing the effect before submission.

## Usability risks

- **Filing an appeal without evidence** - prevention: the checklist lists required documents before submission and warns evidence is mandatory; recovery: the refusal highlights what is missing with a "find document" link.
- **Expecting the haircut to be restored** - prevention: the pre-appeal panel says what clearing would and would not restore; recovery: the receipt states what was and was not restored.
- **Forgetting a buyer is blacklisted** - prevention: the marker is visible on the buyer card and in the directory filter; recovery: other buyer options are listed beside it.
- **Losing the history after resolution** - prevention: the timeline keeps every attempt; recovery: the default stays inspectable after the appeal.
- **A missing recovered amount read as zero** - prevention: before the collection posts, the recovered line says "recovered: pending", never $0, and the haircut is only shown once both amounts exist; recovery: the timeline shows the collection as the next step.
- **Submit disabled with an invisible reason** - prevention: Submit is blocked only by missing evidence, and each missing item is marked on the checklist with why; recovery: "find document" links straight to the item.
- **Estimate dressed as settled** - prevention: the expected collection with its haircut is labelled "(estimate)" and is distinct from the posted amount on the receipt.

## Emotional experience and pacing

- **Before:** suspicion when a payment does not arrive.
- **During:** investigative focus while assembling evidence.
- **After:** vindication on a cleared marker; honest resignation on a refusal, with the reason visible.
- **Peak and ending:** the appeal verdict is the peak; the receipt is the ending. Remove helplessness: there is always a next action and a record.

## Juice and feedback moments

- **Default banner** (level 2): the receivable card marks the haircut and delay with amounts, not alarm red; reduced motion: static banner; sound: none.
- **Appeal stamp** (level 3): the verdict stamps cleared or refused onto the marker; reduced motion: text verdict; sound: a stamp, opt-in.
- **Evidence checklist** (level 1): each item checks with words; reduced motion: same; sound: none.
- **Marker update** (level 2): the buyer card marker changes text from "appeal open" to "cleared"; reduced motion: same; sound: none.

## Open questions

- Is a default fairer to learn from than to avoid in the tutorial?
- Do students understand a permanent haircut before they appeal, or only after?
- Is the appeal gate better taught as a checklist or as a rejected first attempt?

## Acceptance criteria

- [ ] A default shows the promised amount, recovered amount, haircut and delay.
- [ ] The blacklist marker is visible on the buyer and explains its effect.
- [ ] The appeal dialog lists the required evidence before submission.
- [ ] An appeal without evidence is refused with the missing items named.
- [ ] An appeal with evidence changes the marker and the related state, and the receipt says what changed.
- [ ] The player can always see whether a buyer is blacklisted before contracting.
- [ ] The default history stays inspectable after resolution.
- [ ] The result appears in the journal and inbox and links to the receivable and buyer.
- [ ] No raw receivable id, marker code or JSON appears on the default screen; ids are confined to a disclosure.
- [ ] Amounts, dates and delays are unit-labelled and tabular, and the expected collection is marked as an estimate until posted.
- [ ] The pre-appeal panel shows what clearing would and would not restore before submission.
- [ ] The verdict ends on an in-dialog receipt, and a test names the gate: an appeal without the required evidence is refused and the marker is unchanged.
- [ ] The appeal dialog is axe-clean, has no horizontal overflow at 360 px, and checklist statuses are words with focus returning to the default screen on Escape.

## Core dependencies (out of scope)

- Haircut percentage, collection delay, recovery rate and appeal evidence rules are engine calibration.
- Default probability and buyer behavior come from the reputation and contract systems.
- What an appeal legally restores is engine policy; the UI must describe it exactly.
