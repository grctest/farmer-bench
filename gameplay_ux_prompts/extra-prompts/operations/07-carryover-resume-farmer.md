# Carryover-resume farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/07-carryover-resume-farmer.md`. Focus: paused work waits fairly - it keeps its place, its machine hold and an honest clock, then resumes or lets go by a rule the player can see.

## Player fantasy

Paused work is a held note, not a lost one. The job keeps its place in line, the machine stays reserved for a fair number of days, and a visible clock says when it will come back or when the farm will give up on it. You always get the chance to act before the farm decides for you.

## Goals

- **Visible pauses:** every paused order shows why it paused, what would resume it, and how long it has waited.
- **Conditions that persist:** a resume condition the player sets is recorded and can be read back later.
- **Real gating:** auto-resume happens only when the condition is genuinely met and the day bounds allow.
- **Bounded holds:** the machine hold is honored before a held order can resume.
- **Bounded overdue:** an overdue order cancels only at its day bound, with a receipt.
- **No bypass:** no generic cancel or night pass silently skips the resume decision.
- **Learning:** the student learns that pausing is a decision with a clock, not a forgotten switch.

## Where it appears

- **Guided Farm:** the Paused rail in Work Orders - cards with a pause reason, resume conditions, days paused, a machine-hold chip and an overdue countdown. The Night recap carries any auto-resume or auto-cancel with its reason.
- **Manual:** the carry-over tool form for setting or clearing resume conditions - brief.
- **AI cockpit:** the paused order's state with its condition evaluation and the last auto decision - brief.

## Core loop

1. **Notice** the paused card: reason, condition, days paused and the countdowns.
2. **Choose** to set or clear a condition, repair the blocker, or resume now.
3. **Confirm** a resume in the card after a preview of crew, machine and cost.
4. **See** the result: the order returns to the queue, or a night receipt explains an auto-resume or cancel.
5. **Plan** the repair or the replacement before the overdue bound arrives.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a paused order | Paused rail | Card | Reason, conditions, counters and actions |
| Set a resume condition | Card > Resume when... | Condition from the engine's list | Condition recorded and shown on the card |
| Clear a condition | Card > Condition chip | - | Condition removed; the card says "no condition" |
| Resume now | Card > Resume | Confirmation | Order returns to the queue if the machine is free |
| Cancel | Card > Cancel | Confirmation | Order cancelled; partial work and costs are receipted |
| Inspect the history | Card > History | - | Pause, condition changes, auto decisions and their days |

- The resume condition is chosen from the engine's supported list (a picker with the current condition selected), never typed; "no condition - wait for me" is the default and the card reads it back verbatim.
- Resume and cancel are one confirmation each: the card repeats the crew, machine and cost to be re-bound, and the days that will be released.

## Screens and panels

- **Paused card:** order id, field, pause reason ("seeder broke down"), condition chip, "Paused 3 days", "Machine held 2 more days", "Overdue in 4 days".
- **Condition picker:** only the conditions the engine supports, each in plain language, with "no condition - wait for me" as a default.
- **Countdown chips:** text plus icon; when the engine does not publish a remaining count, the card shows "paused since day 12" instead.
- **Resume preview:** crew, machine and cost that will be re-bound, plus what happens to the queue position.
- **Night recap section:** "Auto-resumed #31 - condition met" or "Auto-cancelled #44 - overdue 7 days" with a link to the record.
- **Empty state:** "No paused work. Orders pause here when a machine breaks or a crew is missing."

## Feedback and consequences

- **Before commitment:** the resume preview names what will be re-bound and the cost; the cancel preview names the partial work that will be lost.
- **After commitment:** the card leaves the rail with a receipt, and the queue shows the order in its new state.
- **Auto decisions:** always announced in the Night recap with the rule and the day, never silent.
- **Never hide:** a condition that is not yet met, a hold that blocks resume, or a counter the engine cannot compute - "not available" rather than a guessed day.
- **In-dialog receipt:** resuming or cancelling ends on a receipt in the card - order id, what was re-bound or released, the cost, and the queue position - with "Back to the rail" rather than a toast.
- **Deal visible before commitment:** the confirm step shows the condition's current state, the machine hold left, and the cost of resuming now versus waiting, so the player chooses with the same facts the engine will use.

## Progression and unlocks

- **New player:** a paused card with its reason and a "Resume" button.
- **First breakdown:** the machine-hold chip and the condition picker appear.
- **Mid game:** the overdue countdown and the Night recap entries.
- **Later:** setting conditions in advance becomes the efficient way to run a season.

## Failure and recovery

- "This order can't resume yet - its condition hasn't been met." -> the condition chip shows the current state.
- "The machine is held for 2 more days." -> the chip links to the machine card.
- "This order was auto-cancelled after the overdue limit. Partial work and costs are in the journal." -> the record stays open.
- "That condition isn't available for this order." -> the picker shows the supported list.
- Every refusal leaves the order paused and is kept in the journal with its reason.

## Workers and automation

A paused order may hold a crew or a machine; the card says which and for how long. Resuming re-binds them, and cancelling releases them with a receipt. Night passes can auto-resume or auto-cancel, and the recap attributes the action to the pass so the player never wonders who moved the job.

## Accessibility and comfort

- Pause, hold and overdue are icon plus text; countdowns are readable without color.
- Day counters use tabular figures with units ("3 days", "day 12").
- The condition picker is a keyboard list with the current condition announced.
- Reduced motion: countdowns update as text; the card leaves the rail without sliding.
- Sound is opt-in: a soft return chime on resume and a low, calm tone on auto-cancel.
- Keyboard alone: Tab moves card by card in the paused rail, Enter opens a card, the condition picker is a native listbox, Escape closes the card and returns focus to the same card.
- At 360 px the paused card wraps its chips (reason, condition, days paused, hold, overdue) instead of overflowing, and every chip and action meets the 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows a job can be interrupted by a broken machine or missing crew.
- **Likely misconception:** "Paused means gone" or "Resume is instant." The card shows the held place and the machine hold.
- **First success:** setting a condition and watching the order resume when it is met.
- **Teaching order:** pause reason -> days paused -> condition -> resume preview -> auto decision in the Night recap.
- **Safe practice:** Practice mode; conditions can be cleared, and a cancelled order's record stays readable.

## Usability risks

- **A paused order quietly disappears** - prevention: the rail always lists it with its clock; recovery: the Night recap and history show where it went.
- **Resume ignores the hold** - prevention: the resume button is disabled with the hold reason; recovery: the machine card shows the remaining hold.
- **A generic cancel bypasses the decision** - prevention: cancel shows its consequence and the auto path is logged; recovery: the history distinguishes player cancel from auto cancel.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days; recovery: if missing, the card shows the pause day only.
- **Resume is disabled by an invisible hold** - prevention: the button carries the hold reason and remaining days in text, with a link to the machine card; recovery: the card re-enables the moment the hold clears.
- **A missing counter reads as zero days** - prevention: an unpublished count shows "paused since day 12", never "0 days left"; recovery: the history lists the real days.

## Emotional experience and pacing

- **Before:** mild worry - something stopped.
- **During:** reassurance while reading the reason and the clock; the player feels in control of the decision.
- **After:** relief on a clean resume; acceptance on an announced cancel.
- **Peak and ending:** the peak is the condition being met and the job returning; the ending is a quiet rail. Remove the feeling that paused work is punished unpredictably.

## Juice and feedback moments

- **Order pauses** (level 1): the card moves to the rail with the reason chip; reduced motion: instant move; sound: a soft pause note, opt-in.
- **Condition met** (level 2): the chip flips to "met" and the resume button lights; reduced motion: static chip change; sound: a two-note ready cue, opt-in.
- **Auto-cancel** (level 2): a calm receipt rather than a punishment flash; reduced motion: static receipt; sound: one low tone, opt-in.

## Open questions

- Should the player be able to extend a hold or an overdue bound, or only resume sooner?
- Which resume conditions are worth teaching first?
- Should auto-cancel keep the partial work on the field, or only in the record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A resume condition can be set, read back and cleared.
- [ ] Auto-resume happens only when the condition is met and the day bounds allow.
- [ ] The machine hold is honored before resume, and the overdue bound is honored before cancel.
- [ ] No generic cancel or night pass skips the resume decision without an announced reason.
- [ ] Day counters come from the engine or show an honest unavailable state.
- [ ] No raw order id, tool name or JSON appears on a player surface; the order reads by field and reason, with its id only in the details disclosure.
- [ ] The condition picker offers only supported conditions, defaults to "no condition", and the card reads the recorded condition back.
- [ ] Resume and cancel each show the deal first (re-bound crew and machine, cost, days released) and end in a receipt inside the card.
- [ ] A test names the auto-decision announcement: an auto-resume or auto-cancel always appears in the Night recap attributed to the pass that did it.

## Core dependencies (out of scope)

- The engine owns resume conditions, the auto decision and the hold/overdue bounds; the UI displays them and never decides on its own.
- Night passes and generic cancel paths are engine behavior; the UI can only report and attribute them.
- Work-order state lives in the engine's run state; the rail is a view of it.
