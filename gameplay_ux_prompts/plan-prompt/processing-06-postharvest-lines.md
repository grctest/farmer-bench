# Postharvest lines - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-06-postharvest-lines.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Harvest just dumped a mountain of produce in your yard. You are the packhouse manager: wash and pack it, get it cold, grade it, and get it sold before it slips. This is the fast, satisfying logistics layer of farming - four different tools that turn "good enough" produce into a better-graded, better-paying lot.

## Goals

- Make the four postharvest lines distinct and understandable: wash/pack, hydro-cooler, forced-air cooler, grader/sizer.
- Make the **7-day processing window** the central urgency: a lot must move through the chain, not sit.
- Show up to 8 postharvest lines as a real capacity choice, separate from the six processing lines.
- Make grade improvement visible: what goes in versus what comes out and what it sells for.
- Explain that cooling **preserves** quality instead of degrading it for free.
- Keep every cost and capacity exact and every failure recoverable.

## Where it appears

- **Guided Farm:** Holdings -> Packhouse card; Harvest -> "Send to packhouse" action; Inbox "Fresh lot - 7-day window"; Plan-queue "Wash and pack lot" / "Cool lot" / "Grade lot"; suggestion "A graded lot sells for more"; sale card showing grade premium.
- **Manual:** More Tools -> Postharvest; line list with capacity; process form with a lot entity picker; postharvest status; sale; ledger.
- **AI cockpit:** lots in the chain, time left in the window, grade in/out, line utilization, spoilage risk, sale price by grade.

## Core loop

1. **Notice** a freshly harvested lot and its 7-day window.
2. **Choose** a line and a lot.
3. **Preview** grade change, capacity use, cost and days left.
4. **Run** the step and inspect the improved lot.
5. **Move** it through cooling and grading.
6. **Sell** at the grade-dependent price.
7. **Review** whether the extra step paid.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect packhouse | Holdings -> Packhouse | - | Lines, capacity (max 8), utilization |
| Build line | Shop -> Postharvest | Line type | Adds one of the four lines, up to 8 |
| Process lot | Line card -> Process | Lot, line | Lot re-graded; cost posted |
| Move lot | Lot -> Next step | Destination line | Lot enters the chain step |
| Inspect lot | Lot -> Details | - | Grade, days left in 7-day window, value |
| Sell | Lot / Market | Lot, kg | Grade-dependent price |
| Status | More Tools -> Postharvest status | - | Every line and queued lot |

- The process dialog uses a lot picker (crop, grade, kg, days left - never a lot id) filtered to fresh lots and a line picker grouped by Available/Busy/Not built with reasons, the units chip on every number ("days", "kg", "$"), and the next valid step defaulted for the picked lot.

## Screens and panels

- **Packhouse card:** four line chips (wash/pack, hydro-cooler, forced-air cooler, grader/sizer), each with capacity and status; a top-line "3 of 8 lines built".
- **Pipeline view:** Harvest -> Wash/Pack -> Cool -> Grade -> Sell, with lot chips moving along; each chip shows days left.
- **Window timer:** a 7-day countdown per lot, clearly labelled "processing window, not shelf life".
- **Process dialog:** lot picker, line picker, preview "Grade B -> Grade A, 2 days used, cost $X, estimated sale +$Y".
- **Grade ladder:** a simple visual from cull to premium with the current lot position.
- **Empty state:** "No fresh lots - harvest something first."

## Feedback and consequences

- **Before:** grade change, capacity, cost, days left and the sale-price delta.
- **After:** new grade, journal line, ledger, and the lot's new position.
- **Window warning:** amber at 3 days, red at 1; "This lot expires from the fresh chain tomorrow."
- **Expired window:** "The 7-day postharvest window closed - the lot can no longer be cooled or graded." Offer a salvage sale.
- **Cooling:** "Cooling preserved grade - no quality lost this step."
- **Capacity:** "All cooling lines are busy - queue or wait."
- **Sale:** grade-dependent price is read-only and shown at every outlet.
- **The deal before the trigger:** the process dialog frames grade in -> grade out, capacity used, days consumed and the sale-price delta in one block before confirm, with the price delta labelled "estimate".
- **In-dialog receipt:** the result stage keeps the new grade, days left, cost and the lot's new position with "Next step" and "Done", so a lot clearing the chain is traced step by step inside the dialog instead of only in the journal.

## Progression and unlocks

- Unlocks with the first harvest that can benefit from packing.
- Tutorial: wash/pack one lot -> cool it -> grade it -> sell it.
- Later: run a full chain within 7 days, keep 8 lines utilized, and measure the grade premium earned.
- Capacity (8) and the window create the strategic puzzle.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Wrong lot | "This lot is not fresh or is already processed." | Choose a valid lot |
| Window expired | "The 7-day window closed." | Salvage sale; plan faster next time |
| Capacity full | "All lines of this type are busy." | Queue, build another line, or wait |
| Line cap | "You already have 8 postharvest lines." | Retire one or use the chain you have |
| No cash | "This step costs $X; you have $Y." | Sell a lot or borrow |
| Duplicate step | "This lot already went through this line." | Inspect the lot |
| Caller price | No price field | Read-only grade price |

## Workers and automation

- Packhouse crew duties: "Run wash/pack", "Move cooled lots to grading".
- Optional duty: "Auto-route fresh lots through the best available chain" with a preview of each step and a stop before sale.
- The packhouse manager contact can suggest the best line for a lot.

## Accessibility and comfort

- Keyboard path from harvest to the packhouse card and through each step.
- The grade ladder uses labels plus shapes, not color alone.
- Units: days, kg, $, grade letters.
- The window timer has a text value and is announced at 3, 1 and 0 days.
- Reduced motion on lot chips.
- The pipeline's lot chips and the process dialog are keyboard-reachable in pipeline order, each lot chip announced with grade and days left; Escape closes the dialog and returns focus to the chip that opened it.
- At 360 px the pipeline view scrolls as one vertical list with no horizontal overflow, lot chips and line chips are 44 px targets, and axe is clean with the process dialog open; the accessible names match the visible grade letters and timer text.

## Player mental model and learnability

- **Prerequisites:** the student can read a harvested lot's grade and value, and knows a grade letter can go up.
- **Likely misconception:** the 7-day timer is shelf life. It is the processing window, so every timer must be labelled "processing window, not shelf life".
- **First success:** wash and pack one fresh lot, watch its grade improve, and sell it for more than the unprocessed price.
- **Teaching order:** wash/pack, cool, grade, then routing a lot through the chain; one line does one step.
- **Safe practice:** the first harvest lot is small, and each process dialog previews the grade change and cost before the player commits.

## Usability risks

- **Letting a lot sit past day 7** - prevention: a window chip on every lot chip with amber at 3 days and red at 1; recovery: a salvage sale and a journal line that explains the expired window.
- **Doing the steps out of order** - prevention: the pipeline view shows the valid next step for each lot; recovery: the dialog names the step to do first and keeps the lot in place.
- **Building another cooling line when the grader is the bottleneck** - prevention: line chips show utilization and flag the busiest line; recovery: retire or repurpose a line.
- **Trusting the estimated sale price as the real one** - prevention: "estimate" on the preview; recovery: the final ticket and the journal pair estimate with actual.
- **A busy line looking broken** - prevention: a disabled line row says why ("all hydro-cooler lines busy until day 41") next to a queue option; recovery: queue, build another line, or wait with the day shown.
- **Days left read as shelf life or as zero when missing** - prevention: the chip is labelled "processing window" and a lot with no recorded harvest day shows "window unknown" rather than 0 days; recovery: the lot inspector explains what is missing.

## Emotional experience and pacing

- **Before:** urgency - harvest just dumped a mountain of produce in the yard.
- **During:** fast, tactile sorting; each line is a small satisfying decision.
- **After:** relief when a lot clears the whole chain inside the window; honest loss when it expires.
- **Peak and ending:** the graded lot hitting a premium buyer is the peak; the window closing on the last lot is the ending. Remove panic by making the remaining days always visible.

## Juice and feedback moments

- **Lot enters the chain** (level 2): the lot chip slides along the pipeline and the 7-day timer starts; reduced motion: the chip jumps with a text update; sound: conveyor clunk, opt-in.
- **Grade stamp** (level 2): the grade ladder animates one rung up with the new letter; reduced motion: instant letter change; sound: stamp thud, opt-in.
- **Window warning** (level 1): the timer shifts amber then red with a plain sentence; reduced motion: static colour plus text; sound: none.
- **Premium sale** (level 3): the ticket shows grade premium against the base price; reduced motion: final numbers; sound: cash, opt-in.

## Open questions

- How many chain steps can a student hold in mind before the pipeline view needs a numbered guide?
- Does cooling before grading actually pay under the current grade rules, or does it only slow decay?
- What is the right default route for a first harvest - fully manual, or auto-routed with a stop before sale?

## Acceptance criteria

- [ ] A student can take a fresh lot through the whole chain and sell it without JSON.
- [ ] The four lines are distinct and capped at 8 total.
- [ ] The 7-day window is visible at every step and is not confused with shelf life.
- [ ] The preview shows grade change, cost and sale-price delta.
- [ ] Cooling preserves grade rather than silently degrading it.
- [ ] An expired window is reported and recoverable.
- [ ] The sale price is grade-dependent and read-only.
- [ ] The AI cockpit can trace each lot's steps and the premium earned.
- [ ] The process dialog previews grade in -> grade out, capacity, days consumed, cost and the estimated sale-price delta before confirm.
- [ ] Lot and line pickers replace free-text ids; a busy or unbuilt line states its reason instead of disappearing.
- [ ] Every step ends in an in-dialog receipt with the lot's new position and a next step, in the same shell as the packhouse card.
- [ ] At 360 px the pipeline has no horizontal overflow, targets are 44 px, axe is clean, and a test names the "processing window, not shelf life" label.
- [ ] A lot missing its harvest day shows "window unknown", never 0 days left.

## Core dependencies (out of scope)

- Per-line capital and throughput values for the four postharvest lines.
- Grade derivation from lot/crop state and the processing-window mechanics.
- The shared graded sale gate across spot, elevator, logistics and Night outlets; NAV.
