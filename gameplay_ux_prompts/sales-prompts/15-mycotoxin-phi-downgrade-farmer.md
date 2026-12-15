# Mycotoxin and PHI downgrade - gameplay UX prompt

> Adapted from `prompts/sales-prompts/15-mycotoxin-phi-downgrade-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the weight of a compliance decision: the sprayer was out last week, the grain is a little wet, and one early harvest can turn a good lot into a rejected load.

## Goals

- Make the pre-harvest interval a visible clock on the field, the harvest dialog and the calendar.
- Teach wet holding as a mold risk with a time component, not a vague warning.
- Show the path from a compromised lot to a real consequence: sample grade, residue failure, buyer rejection or a price penalty.
- Give the player prevention levers: wait to harvest, aerate or dry, divert to feed, test before selling.
- Make traceability a checklist that matters at the buyer gate, with missing documents named.
- Offer a recovery route: retest, clean, appeal, insurance claim or a different buyer.

## Where it appears

- **Guided Farm:** a Compliance card in the Field drawer and the Harvest banner, a PHI countdown chip, a wet-bin risk card and rejection notices in the Inbox.
- **Manual:** the spray log, the harvest form's PHI warning, the residue test request, the traceability document checklist and Records → Compliance.
- **AI cockpit:** a decision card showing the model checking PHI, choosing to delay harvest or divert, and the buyer outcome in replay.

## Core loop

1. **Notice.** "Corn field 3: harvest opens in 3 days (spray interval)" or "Bin B is wet and warming".
2. **Read.** The Compliance card shows the product, the applied day, the interval, the earliest harvest day, the lot status and the buyer requirements.
3. **Prevent.** The player delays harvest, starts aeration or drying, or plans a feed diversion.
4. **Check.** Before selling, the player requests a residue test and reviews the traceability checklist.
5. **Confirm.** The sale dialog previews the buyer's acceptance rules and what happens if the test fails.
6. **See.** The test result, the buyer response and the settlement ticket with any penalty or rejection.
7. **Recover.** Clean, retest, appeal, claim insurance or sell to an accepting channel.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read PHI status | Field card → Compliance | field, lot | Earliest harvest day and current status |
| Delay harvest | Harvest dialog → Wait | days | Field stays unharvested with a risk note |
| Aerate or dry | Bin card → Aerate/Dry | bin, hours or target | Mold risk reduced; cost preview |
| Request a residue test | Compliance → Test | lot, lab | Cost, wait and result |
| Review traceability | Compliance → Documents | lot | Checklist with missing items |
| Sell with disclosure | Buyer card → Sell | lot, buyer | Preview with acceptance conditions |
| Divert to feed | Lot card → Divert | lot, destination | Lower-value channel with a receipt |
| File an appeal | Rejection letter → Appeal | evidence | Outcome after a wait |
- **Control specificity:** the wait dialog picks the field and shows the earliest harvest date next to a day stepper bounded to the remaining interval and defaulted to all of it; the residue test request picks the lab with its cost and lead time on each option; the appeal takes evidence from a document picker, not a path typed by hand.

## Screens and panels

- **PHI clock.** Product, applied date, interval, earliest harvest date and a countdown; on the field map the field shows a small "PHI" tag.
- **Wet-holding risk card.** Moisture, temperature, days held, mold-risk meter with words, and two actions: dry/aerate or sell/divert now.
- **Compliance panel.** A per-lot checklist: PHI clear, moisture safe, traceability complete, residue test current.
- **Residue test result.** Pass/fail with the measured value, the limit, the lab and the date; a fail names the likely cause.
- **Traceability checklist.** Required documents with status and the place to file each; incomplete items are named, not a generic "incomplete".
- **Rejection letter.** Buyer, lot, reason, allowed next steps (retest, clean, appeal, alternate buyer) and the date.
- **Empty state.** "No compliance holds. Keep bins dry and respect spray intervals."

## Feedback and consequences

- Before spraying: the harvest window and PHI shown in the spray dialog, with a warning if the interval collides with the expected harvest.
- Before harvest: "Harvesting today would break a 3-day interval" with the consequences and the wait option.
- Before selling: the risk of a failed test and the buyer's rule, plus the penalty if it fails.
- After the test or rejection: a plain explanation and the next valid action.
- A downgrade is always attributed: "Sample grade: mold damage from 6 days in a wet bin" on the ticket.
- The deal is visible before commitment: the harvest dialog states the days remaining, the consequence of harvesting anyway and the wait alternative, and the sale dialog shows the buyer's acceptance rule and the penalty if the test fails - never only after the rejection.
- The test, the rejection and the appeal each end in a receipt (measured value versus limit, grade or penalty applied, next actions) that stays on screen; the appeal's wait is shown on the letter, not in a toast.

## Progression and unlocks

- First crop: the PHI clock in the spray lesson.
- After the first harvest: wet-holding risk and the traceability checklist.
- After the first rejected load: the residue test and appeal flow.
- Later: premium buyers with stricter standards and contracts with compliance clauses.

## Failure and recovery

- **PHI breached:** the lot is flagged, with "sell to a feed channel", "retest", "wait for the next buyer" and "read the rule".
- **Residue failure:** the rejection explains the value, the limit and the retest option; a feed diversion is offered.
- **Incomplete traceability:** the checklist names each missing document and where to get it.
- **Moldy bin:** the emergency card shows drying, diverting and discarding side by side with the cost of each.
- **No buyer accepts the lot:** a list of accepting channels, including the discount ones, and an insurance check.

## Workers and automation

- The crop consultant can flag PHI conflicts; the food-safety lab contractor handles tests; both appear as named services with lead times.
- Automation can "alert 2 days before a PHI window opens" or "start aeration when bin temperature rises", with a rule summary and a log.
- The plan queue shows the spray, the wait and the harvest as linked chores.

## Accessibility and comfort

- The countdown is text ("opens in 3 days") and a date, not a color-coded bar alone.
- Mold risk is a word plus a number plus a meter.
- Document checklists are keyboard navigable, with status as text.
- Rejection letters are readable prose with headings and a next-action list.
- Reduced motion disables the meter pulse.
- Keyboard path: field → Compliance → Wait/Test → Review → receipt; the document checklist is reachable item by item and Escape returns focus to the compliance card.
- At 360 px the traceability checklist and the rejection letter wrap with no horizontal overflow, checkboxes and next-step buttons are 44 px, and axe reports no serious/critical violations with the sale dialog open; the PHI chip's name is the full sentence ("harvest opens in 3 days on day 14"), not a bare dot.

## Player mental model and learnability

- **Prerequisites:** the student has sprayed a field and knows a product has a label.
- **Likely misconception:** the PHI is a suggestion, or wet grain is fine if it is cool. The PHI clock must be on the harvest dialog, and the wet-bin card must show mold risk with a time component.
- **First success:** see the PHI countdown, harvest after it clears, then run a residue test and read a pass with the limit shown.
- **Teaching order:** PHI in the spray lesson, harvest timing, wet-holding risk, the traceability checklist, then the test and the rejection or appeal path.
- **Safe practice:** the compliance panel is read-only, and delaying harvest and aerating are reversible choices with a risk note.

## Usability risks

- **Harvesting inside the PHI window** - prevention: the harvest dialog states the remaining interval and the consequence; recovery: Wait keeps the field standing with the risk note.
- **Selling without traceability complete** - prevention: the checklist names each missing document and where to file it; recovery: the buyer gate lists what is missing before the sale.
- **Treating a failed test as the end** - prevention: the rejection letter lists retest, clean, appeal, alternate buyer and insurance; recovery: each route starts from the letter.
- **A disabled Sell with an invisible reason** - prevention: when traceability is incomplete or the test is stale, the buyer gate lists each missing item by name; recovery: every item links to where it is filed, and the test request sits in the same gate.
- **A missing date read as no restriction** - prevention: an unpublished interval or test date reads "not published", never "clear"; recovery: the PHI clock says what is known and offers the consultant service.

## Emotional experience and pacing

- **Before:** caution - the sprayer was out last week.
- **During:** responsibility, with the clock and the checklist doing the worrying.
- **After:** either a clean pass or a fair path back from a failure.
- **Peak and ending:** the residue test result is the peak; the buyer's response on the settlement is the ending. Remove shame - a failure is attributed to a cause, not to the player.

## Juice and feedback moments

- **PHI countdown** (level 1): the chip counts days and shows a date; reduced motion: text only; sound: none.
- **Mold-risk meter** (level 1): the word, number and meter move as days held rise; reduced motion: text and number; sound: none.
- **Residue test result** (level 3): pass or fail lands with the measured value and the limit; reduced motion: final result; sound: none - a failure should never sound celebratory.

## Open questions

- Do students plan spraying around harvest, or is the PHI only noticed at the combine?
- Is a wet-bin risk card enough to prompt aeration, or does it need a cost comparison?
- Should an appeal ever succeed? A deterministic outcome may teach more than a random one.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The PHI clock is visible before spraying and before harvesting.
- [ ] A wet-held lot shows a mold-risk estimate and two concrete next actions.
- [ ] A residue failure or grade downgrade changes the buyer's response and the settlement visibly.
- [ ] Traceability gaps are named individually with a fix for each.
- [ ] The same seed produces the same mold risk, test results and buyer responses.
- [ ] No raw tool name, JSON or lot id appears on the PHI clock, checklist or rejection letter; the product is named as the label reads.
- [ ] The wait control is bounded by the remaining interval and shows the earliest harvest date beside it before commitment.
- [ ] A blocked sale names each missing document and links to the fix; no disabled control lacks a visible reason.
- [ ] The test result and the sale end in a receipt with value versus limit, penalty and next actions, not a toast.
- [ ] At 360 px the checklist and letter have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.

## Core dependencies (out of scope)
- The mold and mycotoxin risk model, and whether it changes grade or payment.
- PHI enforcement at harvest and the residue-test outcome model.
- Whether traceability completeness gates buyer acceptance or is advisory.
- Grade discount tables and buyer acceptance rules.
