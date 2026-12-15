# Honest-advice reader - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/01-honest-advice-reader-farmer.md`. Focus: the Guided Farm experience of reading advice that is honest about its accuracy without ever handing the player the hidden truth it was based on.

## Player fantasy

You are a farmer with a kitchen table full of opinions: the agronomist, the seed rep, the neighbour, the radio. Some are sharp, some are biased, all are confident. You want to weigh them like a professional - source, track record, how old the tip is - and make your own call, never feel that the game quietly solved the field for you.

## Goals

- **Compare advice honestly:** every advice row names its source, a confidence band and its age in days.
- **See bias without seeing truth:** an advisor leaning optimistic or cautious is visible as a tendency, never as the concealed value.
- **Never reconstruct:** no mix of published absolute error and later outcome should let a player solve for the hidden truth; the detail view says what is published and what is withheld.
- **Spend wisely:** advice costs time or money, so its value is legible before the player acts on it.
- **Learn calibration:** after settlement, compare the advice with what happened and see the error, not just a verdict.
- **Stay in control:** the advisor advises; the player acts.

## Where it appears

- **Guided Farm:** the Advice inbox card on the farm desk, the advisor detail drawer, the source catalog and the settlement check card in the season journal.
- **Manual:** the `get_advice` form with a source picker and a date filter - brief.
- **AI cockpit:** the advice call log with published fields and a withheld-field marker - brief.

## Core loop

1. **Notice** the Advice inbox badge: two new tips, one expiring.
2. **Open** a tip and read its row: source, confidence, age and the one-line claim.
3. **Compare** sources on the same question in the source catalog.
4. **Choose:** act on it, pin it to the plan queue, or wait for a fresher read.
5. **Confirm** the action it feeds - planting, spraying, selling - in the normal action dialog.
6. **Check** after settlement: the realized value beside the advice and its error.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a tip | Advice inbox | Tip row | Opens the drawer with source, confidence, age and claim |
| Compare sources | Detail drawer > Sources | Question | One row per advisor with accuracy band, bias tendency and age |
| Pin to plan | Detail drawer | - | Adds a plan-queue chip pointing at the tip |
| Ask again | Detail drawer | Advisor | Requests a fresh tip and shows the cost or wait |
| Mark to check | Detail drawer | Settlement day | Creates a check card in the journal |
| Open settlement check | Journal | Advice id | Realized value, absolute error and a plain-language verdict |

- **Control specificity:** "Ask again" pairs an advisor select (grouped by topic, each option showing last-heard day and confidence band) with a question picker; "Mark to check" is a settlement-day picker bounded to the chosen field's settlement window, never a free-text day.
- **Bounds, units, defaults:** the settlement day defaults to the field's next settlement and cannot be set before today; confidence and error are read-only displays with their units (±t/ha), never editable numbers.
- **Picker over id:** the advisor is chosen from the catalog's names and topics and the check card is created from the tip row, so neither an advisor id nor a tip id is ever typed.

## Screens and panels

- **Advice inbox:** one card per tip with a source crest, a confidence chip, an age chip ("3 days old") and the claim in one sentence.
- **Source catalog:** advisors grouped by topic with an accuracy band, a bias arrow and a "last heard" date; there is no hidden-truth column because there is no hidden truth to show.
- **Advice detail drawer:** a "Published" block (accuracy, bias, absolute error with units), a "Withheld" block with a short reason, and the claim.
- **Settlement check card:** advice versus realized value, the absolute error and a quiet "called it / missed it" line.
- **Empty state:** "No advice yet. Advisors publish tips during the morning phase - open the source catalog to see who is available."
- **Unavailable state:** "This advisor does not publish a numeric error. Treat the tip as qualitative."

## Feedback and consequences

- **Before commitment:** the tip shows confidence, age and error band; the action preview names the field and cost it will affect.
- **After commitment:** a journal line such as "Planted field 3 on the agronomist's tip (2 days old, ±0.4 t/ha)".
- **At settlement:** the check card shows realized minus advised, labeled as a settled value, never as an estimate.
- **Warnings:** "This tip is older than the crop stage it describes" and "This source has a strong optimistic bias".
- **Never hide:** the age, the source, the withheld marker, or the fact that a number is an estimate.
- **In-dialog receipt:** after "Ask again" or "Pin to plan", the drawer keeps a receipt line - advisor, question, fee or wait, and what was created - until dismissed, with a "Read another tip" action.
- **The deal is visible before commitment:** the "Ask again" preview shows the advisor's fee or wait, their accuracy band and bias word, and the age of the tip it will replace, in one block above the button.

## Progression and unlocks

- **New player:** one advisor and one crop tip, with the confidence chip explained in place.
- **Early:** the source catalog opens so two advisors can disagree on the same question.
- **Mid:** settlement checks accumulate into a personal calibration strip per advisor.
- **Later:** a "quiet sources" filter and plan-queue pins for tips that need a future day.

## Failure and recovery

- "That tip has expired. The field has moved on." -> the drawer offers the current source list.
- "This advisor is not available this phase." -> shows the phase it returns and offers a reminder chip.
- "No numeric error is published for this tip." -> a qualitative label, not a made-up number.
- "You cannot compare a tip with a settled outcome from a different field." -> the check card links to the matching field.
- Every failed read keeps the tip and its history in the inbox.

## Workers and automation

- Advisors are not crew: they never act on the farm, and the crew does not follow a tip unless the player queues the action.
- A pinned tip rides the plan-queue chip with its source and age, so a later shift can see why the job exists.
- No automation may act on advice silently; the action dialog is always the commit point.

## Accessibility and comfort

- Rows read as "source, claim, confidence, age" to screen readers; the bias arrow has a text equivalent.
- Confidence and age are text chips, never color alone; optimistic versus cautious bias uses an icon plus a word.
- Numbers keep units and tabular figures: "±0.4 t/ha", "3 days old" - never a bare "0.4".
- Reduced motion turns off the settlement draw; sound is opt-in and never the only channel.
- The drawer is keyboard reachable, traps focus and returns focus to the tip row on close.
- "Absolute error" is explained once in a tooltip as "how far the tip was from the truth, in either direction".
- At 360 px the inbox, source catalog and drawer stack in one column with no horizontal overflow; source crests, confidence chips and pin buttons are 44 px targets.
- Accessible names match the visible chip text (source, confidence band, "3 days old") and axe reports no serious or critical violations with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student knows advice can be wrong and that a source has a track record.
- **Likely misconception:** "If I know the error and the outcome, I can work out the true value." The drawer explains that the published error is a band, not an equation, and that the true value stays private.
- **First success:** opening one tip, following it to the source catalog, and pinning it to the plan queue.
- **Teaching order:** what a tip is -> who said it -> how old it is -> how wrong it has been -> what to do with it.
- **Safe practice:** Practice mode with a replayable tip set; checking a tip against settlement costs nothing.

## Usability risks

- **An old tip is treated as fresh** - prevention: age is on every row and older tips get a distinct chip; recovery: one click asks the source for a fresh tip.
- **A confidence chip is read as a chance of profit** - prevention: the chip says "confidence in the estimate", not "chance of success"; recovery: the settlement card shows what confidence actually tracked.
- **A precise-looking error is treated as a guarantee** - prevention: error appears as ± with units and an "estimate" label; recovery: the check card compares it with realized outcomes.
- **Trust risk: a source ranking looks like truth** - prevention: no hidden-truth column exists and the drawer names what is withheld; recovery: switching sources shows the disagreement.
- **An advisor is greyed out with no reason** - prevention: an unavailable advisor stays in the list with its phase and a reason line; recovery: the drawer offers a reminder chip for the phase it returns.
- **A missing error is read as zero error** - prevention: "no error published" is a distinct qualitative state, never a 0 or a dash; recovery: the settlement card marks the tip unscoreable and explains why.

## Emotional experience and pacing

- **Before:** curiosity, the pleasant clutter of opinions.
- **During:** judgment - comparing, discarding, committing to one tip.
- **After:** a small, honest reckoning at settlement: right, wrong or close.
- **Peak and ending:** the peak is a settlement check that lands close after a hard call; the ending is a calibration strip that feels earned. Remove the feeling of being second-guessed by an invisible system.

## Juice and feedback moments

- **Tip arrives** (level 1): a paper card slides into the inbox with the source crest; reduced motion: card appears; sound: none.
- **Settlement check lands** (level 2): the error bar draws from advice to realized; reduced motion: final bar; sound: one soft stamp, opt-in.
- **Advisor calibration milestone** (level 3): a small ribbon on the source card after five checked tips; reduced motion: static ribbon; sound: a short chime, opt-in.

## Open questions

- Should students see numeric bias, or only a word like "optimistic"?
- How many advisors can disagree before the inbox becomes noise rather than a lesson?
- Does a "withheld" marker build trust, or make students hunt for the hidden value?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advice row shows its source, confidence and age.
- [ ] No screen, tooltip or journal line exposes the concealed truth, directly or by reconstruction.
- [ ] A tip without a published error shows an honest qualitative state, not a made-up number.
- [ ] Settlement checks compare advice with realized outcomes on the same field.
- [ ] No advisor id, tip id or raw tool name appears in the inbox, drawer or journal; sources read as the catalog's name and topic.
- [ ] The settlement-day input is bounded to the field's settlement window and defaults to the next settlement; confidence and error are display-only with units.
- [ ] The "Ask again" preview shows fee or wait, accuracy band and bias before the player spends, and the drawer keeps a receipt afterwards.
- [ ] A test asserts that published error plus a later outcome cannot reconstruct the concealed truth.
- [ ] At 360 px the inbox, catalog and drawer have no horizontal overflow, and axe is clean with the drawer open.

## Core dependencies (out of scope)

- Advice accuracy, bias and absolute error are produced by the engine's advice simulation; the UI displays them and never recomputes or fills them in.
- The hidden truth stays engine-owned: the UI can show a withheld marker but cannot show the value.
- Settlement values come from the engine's settlement; the check card compares them and does not estimate them.
