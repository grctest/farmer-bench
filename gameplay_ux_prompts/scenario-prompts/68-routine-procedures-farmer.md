# Routine-procedures farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/68-routine-procedures-farmer.md`. Focus: the Guided Farm experience of skilled handling - dehorning, castration, tagging, hoof trimming and dental care - over a full season.

## Player fantasy

You are the stockperson whose hands are steady and whose records are clean. The animals are not a number - they are a herd you handle with the right person, the right restraint and the right aftercare. The satisfaction is a procedure done well: a calm animal, a skilled operator, a bounded cost, and a welfare report that improves because of you.

## Goals

- **See what is due**: procedure history, species eligibility, follow-ups, operator qualifications and the next action per herd.
- **Match skill to task**: understand which operator specialty and safety certification a procedure needs before it is attempted.
- **Perform with care**: dehorn, castrate, tag, trim hooves and do dental work with the real per-head cost, complication risk and record.
- **Follow through**: handle complications, treatment, withdrawal and follow-up deadlines.
- **Work with the vet**: call the vet, run a pregnancy check, assist a birth and treat alongside routine work.
- **See the value**: welfare, production, sale access and price, and a season comparison of skilled, skipped and complicated procedures.

## Where it appears

- **Guided Farm:** an Animals desk on the farmstead map; a herd care card with due procedures; a skill badge and certification chip; a procedure dialog; a complication follow-up card; a welfare report; a vet card; a sale gate panel; suggestion cards and journal/inbox lines.
- **Manual:** the livestock and workforce tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a herd view of procedure calls, skill checks and rejected action codes - brief here.

## Core loop

1. **Notice** the herd care card: due procedures by species, the operator's skill and certification, any open complication, and the next enabling action.
2. **Choose** a procedure, assign or train a worker, call the vet, or postpone with a reason.
3. **Confirm** after a preview that names head count, per-head cost, complication risk, aftercare, withdrawal and the welfare effect.
4. **See** the result: cash posts, the procedure record is bounded, welfare updates, and a follow-up appears if there is a complication.
5. **Plan** the next procedure or follow-up on the calendar, with the welfare report as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect the herd | Animals desk > Herd | Herd | Procedure history, species eligibility, due follow-ups and operator state |
| Read the welfare report | Animals desk > Welfare | Herd | Welfare index, its drivers and the procedures that would improve it |
| Assign an operator | Animals desk > Procedure > Operator | Herd, worker | A named operator with skill, specialty and certification shown |
| Perform a procedure | Animals desk > Procedure | Herd, procedure | Dehorn, castrate, tag, trim hooves or do dental work with cost, record and complication |
| Handle a complication | Animals desk > Follow-up | Record | Treatment, withdrawal, extra cost and the recovery path |
| Call the vet | Animals desk > Vet | Herd, reason | A paid visit with a report and shared treatment records |
| Sell an animal | Animals desk > Sell | Herd, head, buyer | A sale that respects welfare and withdrawal gates with a price preview |
| Choose the operator | Procedure dialog > Operator | Herd, worker | A searchable worker picker grouped Available / Off shift / Uncertified; each row names skill, specialty and certification, and a disabled worker carries its reason |
| Set the head count | Procedure dialog > Head | Herd, head | A bounded whole-number stepper (1 to the herd's head, default the due head) with the per-head cost and the running total shown |

## Screens and panels

- **Herd care card (always visible):** species, head, welfare band, due procedures, operator skill and certification, open complications, and the one enabling verb.
- **Procedure dialog:** species gate, head count, the operator with skill and specialty, per-head cost, complication chance labelled as an estimate, aftercare and withdrawal.
- **Skill badge:** the operator's specialty, certification and the training path when the gate fails.
- **Follow-up card:** the complication in plain language, the treatment, the withdrawal countdown and the next check date.
- **Welfare report:** the index with its drivers, a trend and the procedures that move it.
- **Vet card:** reason, cost, report and the shared treatment or withdrawal state.
- **Sale gate:** the price, the welfare multiplier, the withdrawal block and the reason in plain words.
- **Empty state:** "No animals yet. Buy a herd, then the care card lists the first due procedure."

## Feedback and consequences

- **Before commitment:** head count, per-head cost, operator skill, complication chance, aftercare, withdrawal, and the welfare or sale effect.
- **After commitment:** cash posts, the procedure record is created within its cap, welfare updates, and a complication appears as a follow-up rather than a hidden penalty.
- **Warnings:** under-skilled operator, missing certification, species mismatch, procedure cap reached, open withdrawal, and a complication that needs the vet.
- **Never hide:** that a complication is a chance rather than a certainty, that records are capped, the withdrawal length, or why a sale is blocked.
- **In-dialog receipt:** after confirm the procedure dialog stays on a receipt with the seal, head treated, per-head and total cost, the welfare change, the withdrawal end day and any complication with its follow-up date - dismissed by the player, never replaced by a toast.
- **Deal on one screen:** the review stage restates head, operator, cost, complication estimate, withdrawal and welfare effect together, so Back returns to the same herd and selection instead of restarting.

## Progression and unlocks

- **New player:** one herd and one simple procedure; "Check what is due" -> "Assign a skilled hand" -> "Perform it".
- **Mid game:** multiple procedures, training and certification, complications and vet work.
- **Later:** a skilled crew, a welfare-driven sale premium, and a season comparison across herds.

## Failure and recovery

- "Your operator's skill is too low for this procedure." -> Show the training or certification path in the crew panel.
- "This species cannot be dehorned." -> The procedure list filters by species.
- "This herd already has the maximum procedure records." -> The oldest record is shown; wait or choose another herd.
- "A complication needs a vet follow-up within 2 days." -> Open the follow-up card.
- "These animals are under withdrawal and cannot be sold." -> Link to the treatment countdown.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- The crew panel is the heart of this feature: worker specialty, certification, hours and assignment.
- A procedure is a work order that binds an operator; the queue shows who is busy and what waits.
- The vet is a paid external service; the game never auto-performs a procedure on the player's behalf.

## Accessibility and comfort

- Full keyboard path: map -> Animals desk -> herd card -> procedure dialog -> confirm; focus is trapped and restored.
- Welfare, withdrawal and skill carry an icon and a word, never color alone.
- Units always: head, %, days, $ and $/head; tabular figures for counts and money.
- The welfare trend has a text summary and a table toggle.
- Reduced motion removes the record pop; the settled values remain. Sound is opt-in.
- 8th-grade copy; "castration", "withdrawal" and "welfare index" are explained on first use, plainly and without euphemism.
- At 360 px the procedure dialog is a bottom sheet with a sticky confirm bar and no horizontal overflow; the head stepper and operator rows keep 44 px targets.
- Axe reports no serious or critical violations with the procedure dialog open, and every control's accessible name matches its visible label (operator, head, procedure).

## Player mental model and learnability

- **Prerequisites:** the student knows animals need handling and care, and that some procedures are done once and some need follow-up.
- **Likely misconception:** that a procedure is a one-click upgrade and any worker can do it. The skill gate, the complication follow-up and the welfare report must show otherwise.
- **First success:** a clean procedure performed by a skilled hand, with the animal healthy and the record complete.
- **Teaching order:** inspect -> assign a skilled operator -> perform a simple procedure -> handle a complication -> call the vet -> read the sale gate.
- **Safe practice:** practice mode with one herd; a procedure is previewed with cost and risk; a complication is recoverable with treatment.

## Usability risks

- **An under-skilled operator is assigned** - prevention: the dialog shows skill against the requirement and disables the confirm; recovery: the training path is one link away.
- **A complication is missed** - prevention: the follow-up card appears in the inbox and on the herd card with a countdown; recovery: treat or call the vet.
- **A procedure is confused with a treatment** - prevention: the care card separates "routine" from "health" and explains each; recovery: the vet card handles the illness.
- **The complication chance is read as a promise of safety** - prevention: label it an estimate and show the aftercare; recovery: the follow-up is already visible.
- **A procedure is disabled with no visible reason** - prevention: each unavailable procedure row names the failing gate (species, certification, record cap) on its face; recovery: the row links to the training path, species list or cap explanation.
- **An unpublished welfare driver reads as zero** - prevention: a driver the engine does not publish shows "not published", not 0; recovery: the welfare report lists exactly what is published and what moves it.

## Emotional experience and pacing

- **Before:** tenderness and a little responsibility - these are living animals.
- **During:** focused competence - restraint, skill, record.
- **After:** satisfaction when the welfare report rises; concern when a complication appears.
- **Peak and ending:** the peak is a herd sold healthy at a good price; the ending is the season welfare report. Remove the feeling of callousness: the copy should treat animals with respect and never as a resource bar.

## Juice and feedback moments

- **Procedure completes** (level 2): the record stamps with its bounded entry and the welfare chip improves; reduced motion: static record; sound: a soft, warm tone, opt-in.
- **Complication appears** (level 2): a calm amber card with the follow-up and the countdown; reduced motion: static card; sound: one low note, opt-in.
- **Vet report returns** (level 1): the report row lands with the treatment and withdrawal; reduced motion: static row; sound: none.
- **Healthy herd sale** (level 3): the sale ticket shows the welfare multiplier and settles; reduced motion: final ticket; sound: a quiet, warm chime, opt-in.

## Open questions

- Should the player see individual animals or an aggregate herd for procedures?
- How much procedure detail is teachable before it becomes medical jargon?
- Should a complication ever be fatal, or always recoverable with cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A procedure shows the species gate, the skill and certification requirement, and the per-head cost.
- [ ] An under-skilled rejection names the training or certification path.
- [ ] A complication creates a visible follow-up with a countdown and a treatment path.
- [ ] Procedure records are bounded and the cap is explained when reached.
- [ ] Withdrawal blocks the sale and links to the countdown.
- [ ] The welfare report shows its drivers and the procedures that move them.
- [ ] Any value the engine does not publish - an exact complication outcome, a future welfare index - shows an honest unavailable state.
- [ ] No raw tool name, JSON or herd/worker id appears on the procedure dialog; the operator is chosen from a labelled picker.
- [ ] Head count is a bounded whole number (1 to herd head), unit-labelled, defaulted to the due head, and the total cost updates from it.
- [ ] The complication chance is labelled an estimate, and an unpublished welfare driver reads "not published", never 0.
- [ ] The review stage shows head, operator, cost, risk, withdrawal and welfare together before confirm, and the confirm ends in an in-dialog receipt.
- [ ] At 360 px the dialog has no horizontal overflow and 44 px targets, axe has no serious/critical violations, and Escape closes with focus returned to the herd card.

## Core dependencies (out of scope)

- Procedure catalog, species eligibility and complication outcomes are engine models; the UI displays their outputs.
- Operator skill, specialty and certification rules are engine authority.
- Welfare index, sale multipliers, treatment and withdrawal are engine rules.
- If the engine does not publish a complication outcome or a future welfare value, the UI shows an honest unavailable state rather than estimating one.
