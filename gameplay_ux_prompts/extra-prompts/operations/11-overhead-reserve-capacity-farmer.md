# Overhead-reserve-capacity farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/11-overhead-reserve-capacity-farmer.md`. Focus: the capacity the player sees is the capacity the scheduler can actually bind - after the overhead reserve and truck-slot limits.

## Player fantasy

You are the crew boss who knows the difference between "we have twelve crew hours" and "we can schedule nine". The reserve is the margin that keeps the farm running - chores, repairs, the unexpected - and the board shows it honestly. When you place one order too many, the farm queues it instead of pretending it fits.

## Goals

- **Honest capacity:** reported crew hours and truck slots match what the scheduler can bind this phase.
- **Reserve visible:** the per-phase overhead reserve is shown and deducted, not hidden in a total.
- **Real bounds:** crew-hour slots and machine/truck slots actually constrain dispatch.
- **Live state wins:** defaults are a baseline only, overridden by the current farm.
- **Queue under overload:** extra orders queue rather than over-bind.
- **Economic:** the player plans around the real limit instead of over-hiring and over-ordering.
- **Learning:** the student learns what an operating reserve is and why a farm keeps one.

## Where it appears

- **Guided Farm:** the Capacity board at the top of the Work Orders view - a crew-hour bar split into work and reserve, truck-slot pips, and a per-phase line "4 of 9 crew hours free, 1 truck slot". The order dialog footer repeats the binding limit.
- **Manual:** the `get_action_capacity` tool form with the phase picker - brief.
- **AI cockpit:** the capacity call and the scheduler's binding decision side by side - brief.

## Core loop

1. **Notice** the capacity board: total hours, the reserve slice, schedulable hours and free truck slots.
2. **Choose** an order or a hire action, with the binding limit in the dialog footer.
3. **Confirm** the order after a preview that says "will bind" or "will queue".
4. **See** the board update: hours bound, slots taken, or the order waiting in the queue.
5. **Plan** the next phase around the reserve rather than around the raw total.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open capacity | Capacity board | Phase | Hours, reserve, schedulable slots and truck pips |
| Place an order | Order dialog | Field, operation, crew | Binds if a slot is free, otherwise queues |
| Inspect the reserve | Reserve slice | - | What the reserve covers and how it was derived |
| Hire or dismiss crew | Capacity board > Crew | Crew member | Live crew changes; the baseline is overridden |
| Check truck slots | Truck pips | - | Bound and free truck capacity this phase |
| Open the overload queue | Board > Queue | - | Orders waiting because a bound was reached |

- The order dialog footer is the control that matters: it names the free hours, the order's need and the bind-or-queue outcome with the number that decided it, and the crew picker lists real people rather than ids.

## Screens and panels

- **Crew-hour bar:** one bar with two segments, "work" and "reserve", and a caption "12 h total - 3 h reserve = 9 h schedulable".
- **Truck pips:** one pip per slot, filled or empty, with "1 of 2 bound".
- **Phase selector:** the four phases, each with its own board.
- **Reserve popover:** "The reserve pays for chores, repairs and the unexpected. It is kept out of every phase's schedulable hours."
- **Order footer:** "This phase: 4 h free - this order needs 2 h. It will bind." or "No hours free - it will queue."
- **Overload queue:** orders that exceed the bound, with the reason and the phase they are waiting for.
- **Empty state:** "No crew hired yet. Hire a crew to unlock scheduling."

## Feedback and consequences

- **Before commitment:** the footer states bind or queue with the number that decides it.
- **After commitment:** the bar and pips update; a queued order shows its place, not a false success.
- **Overload:** "No schedulable crew hours left this phase - your order is queued. The reserve is kept for chores."
- **Never hide:** the reserve amount, a bound truck slot, or a capacity number the engine cannot compute - "not available" rather than a default dressed as live.
- **In-dialog receipt:** placing an order ends in the dialog with either "Bound - 2 h used, 2 h free left" or "Queued - position 2, waiting for hours", with the board's new numbers beside it and a "Place another" action.
- **Deal visible before commitment:** the footer's bind-or-queue line is the deal - free hours, needed hours, truck slots - shown before the confirm, and repeated in the receipt so the two never disagree.

## Progression and unlocks

- **New player:** the crew-hour total and one order.
- **First overload:** the reserve slice and queue copy appear when the player first runs out of hours.
- **Mid game:** truck pips and the phase selector.
- **Later:** planning a whole day around the reserve becomes a deliberate strategy.

## Failure and recovery

- "No crew hours left this phase - the reserve is kept for chores. Your order is queued." -> the queue is linked.
- "All truck slots are bound. Wait for one to return or use a smaller truck." -> the pips show which order holds each slot.
- "That crew member is already assigned this phase." -> their card shows the order.
- "The capacity report and the scheduler disagree. This is a record issue - your orders are unchanged." -> a report action keeps the phase and numbers.
- Every refusal leaves the board and the orders unchanged.

## Workers and automation

The board is the crew's day: each operator slot is a real person, and a bound order names who holds it. The reserve is the crew time kept for chores and repairs, and the board says so in plain language. Hiring changes the total, but the reserve is deducted first, so the player sees the true schedulable gain. Night automation that binds work competes for the same slots and appears in the morning receipt.

## Accessibility and comfort

- The crew-hour bar has a text equivalent and never relies on segment width alone.
- Truck slots are pips plus a count ("1 of 2"), not color.
- Reserve and schedulable numbers use tabular figures with units ("3 h", "9 h").
- The phase selector is keyboard-operable with the current phase announced.
- Reduced motion: bars and pips update instantly; no filling animation is required.
- Sound is opt-in: a soft notch when a slot binds and a calm queue tone.
- Keyboard: the phase selector is a tablist with arrow keys, the crew-hour bar has a text equivalent reachable with Tab, and the order footer is announced when the dialog opens so a screen-reader user hears bind-or-queue first.
- At 360 px the crew-hour bar stacks above the pips and the reserve popover opens as a bottom sheet, with no horizontal overflow and 44 px targets on the pips and phase tabs.

## Player mental model and learnability

- **Prerequisites:** the student knows crew and machines do the work and a day has phases.
- **Likely misconception:** "Reported crew hours are what I can schedule." The reserve slice and the schedulable caption correct it.
- **First success:** placing an order that binds exactly when the board says it will.
- **Teaching order:** total hours -> reserve -> schedulable -> truck pips -> bind or queue -> overload queue.
- **Safe practice:** Practice mode; cancel a queued order and the board returns to its prior state.

## Usability risks

- **Reported capacity exceeds what binds** - prevention: the board uses the scheduler's reserve-adjusted slots; recovery: a mismatch is reportable with phase and order id.
- **The reserve is invisible** - prevention: it is a labeled segment with a popover; recovery: the order footer repeats the schedulable number.
- **Over-ordering silently over-binds** - prevention: the scheduler queues and the dialog says so; recovery: the overload queue lists every waiting order.
- **Trust risk - a stale default is shown as live capacity** - prevention: live state overrides defaults and the source is labeled; recovery: "Refresh" re-reads the state.
- **An order silently queues while the player believes it bound** - prevention: the footer says "will queue" before confirm and the receipt repeats the queue position; recovery: the overload queue lists it with the phase it waits for.
- **A missing capacity number reads as zero free hours** - prevention: an uncomputable value shows "not available", not 0 h, and the footer says the schedule cannot be judged; recovery: Refresh or the AI cockpit view shows the raw state.

## Emotional experience and pacing

- **Before:** planning - the day's work is ahead.
- **During:** clear-eyed constraint while the bar fills; the reserve feels like care, not a tax.
- **After:** satisfaction when the plan fits; patience when the queue is honest.
- **Peak and ending:** the peak is a fully bound phase that still keeps its reserve; the ending is the day's capacity recap. Remove the frustration of a hidden limit.

## Juice and feedback moments

- **Slot binds** (level 1): the bar fills one notch and the truck pip clicks; reduced motion: instant fill; sound: a soft notch, opt-in.
- **Reserve binds** (level 2): the reserve segment pulses once and the queue notice appears; reduced motion: static notice; sound: a gentle low tone, opt-in.
- **Phase fully planned** (level 2): the board settles with hours and slots aligned; reduced motion: final board; sound: a short planning chime, opt-in.

## Open questions

- Should the reserve be a fixed number, a percentage, or a player setting?
- Should a student be able to override the reserve for a big push, and what would that teach?
- Is truck capacity a separate resource or a machine subtype in the player's mind?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The reserve is visible and deducted from every phase's usable hours.
- [ ] Reported crew hours and truck slots match what the scheduler can bind.
- [ ] Extra orders queue rather than over-bind.
- [ ] Live state overrides capacity defaults, and the source of each number is labeled.
- [ ] Unavailable capacity numbers show an honest state, never a stale default.
- [ ] No raw tool name, phase code or JSON appears on a player surface; the phase reads "Morning / Afternoon / Evening / Night", and crew members are named people, not ids.
- [ ] Every number on the board carries a unit ("h", "slots") and its source ("live" or "baseline"), and the reserve is labelled where it is deducted.
- [ ] The order footer states bind or queue with the deciding number before confirm, and the receipt repeats it after.
- [ ] A test names the reserve deduction: schedulable hours equal total minus reserve, and a hire raises the total without raising the reserve-adjusted free hours beyond the true gain.

## Core dependencies (out of scope)

- The engine owns capacity derivation, the overhead reserve, crew-hour slots and truck bounds; the UI displays them.
- Hiring, morale and comp determine the live crew; the board reflects the resulting state.
- The scheduler's binding decision is engine authority; the UI can only report bind or queue.
