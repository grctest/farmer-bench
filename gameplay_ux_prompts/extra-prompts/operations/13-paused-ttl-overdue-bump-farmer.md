# Paused-TTL-overdue-bump farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/13-paused-ttl-overdue-bump-farmer.md`. Focus: paused work has a fair clock, overdue work gets a bounded nudge, and the player can always act before the farm gives up.

## Player fantasy

Nothing on your farm rots silently. A paused job shows its countdown and what would save it. An overdue job gets a small, capped push so it is not forgotten - but it never jumps the whole line. And when the farm finally cancels work, it hands you a receipt instead of a shrug.

## Goals

- **Counters in view:** paused and overdue status, days used and days left are visible before acting.
- **Bounded TTL:** a paused order cancels at its day bound and not before.
- **Bounded bump:** an overdue order's nightly priority rise is capped.
- **Bounded overdue:** an overdue order cancels at its own horizon, with a receipt.
- **Ruleful resume:** the resume decision follows the bounded rules, not a generic cancel.
- **Recoverable:** a repaired machine or a free operator lets a still-in-TTL order resume as documented.
- **Learning:** the student learns that waiting has a cost and a limit.

## Where it appears

- **Guided Farm:** the Paused/Overdue rail in Work Orders - cards with "Paused 3 of 7 days", "Priority +1 of +2", an overdue badge and the repair/resume actions. Night recap entries announce every auto-cancel and bump.
- **Manual:** the carry-over tool form with the day counters - brief.
- **AI cockpit:** the order's paused reason, counters, last bump and next auto decision - brief.

## Core loop

1. **Notice** the rail: which jobs are paused or overdue and how close they are to a bound.
2. **Choose** a rescue - repair the machine, assign an operator, resume - or let it go.
3. **Confirm** the rescue with its cost and the resulting status.
4. **See** the card update or the auto decision in the Night recap.
5. **Plan** the repair queue so the next job never reaches the bound.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a paused job | Paused/Overdue rail | Card | Reason, counters, bump and actions |
| Repair the blocker | Card > Repair | Machine or part | Machine restored; the job can resume |
| Assign an operator | Card > Assign | Eligible worker | The missing crew reason clears |
| Resume | Card > Resume | Confirmation | Order returns to the queue |
| Cancel | Card > Cancel | Confirmation | Receipt for partial work and costs |
| Inspect the bump | Priority chip | - | Current bump and its cap |

- Repair and Assign are the two real controls: Repair picks a machine or part from the farm's broken ones, Assign picks from eligible operators with their availability, and both preview their cost before confirm.

## Screens and panels

- **Paused card:** "Paused 3 of 7 days - seeder broken" with a TTL bar and a "Repair" button.
- **Overdue card:** "Overdue 2 days - priority +1 of +2" with the next bump preview and the overdue horizon.
- **Priority chip:** the base priority, the bump and the cap, e.g. "5 + 1 (max +2)".
- **Night recap section:** "Priority bumped +1 for #44 (cap reached)" or "Auto-cancelled #31 after 7 paused days".
- **Rescue preview:** cost of repair or assignment versus the value of the work.
- **Empty state:** "No paused or overdue work. The rail is clear."

## Feedback and consequences

- **Before commitment:** the rescue preview names cost, time and the resulting status; the cancel preview names the partial work lost.
- **After commitment:** the card updates; an auto decision is always announced with its reason and day.
- **Bound honesty:** "This job cancels tomorrow if it is still paused." is shown only when the engine publishes the remaining days.
- **Never hide:** the TTL, the bump cap, or a counter the engine cannot compute - "paused since day 12" instead of a guessed countdown.
- **In-dialog receipt:** a rescue or cancel ends on the card with a receipt - repair cost settled and status after, or the partial work and costs lost on cancel - and every auto decision gets the same receipt in the Night recap.
- **Deal visible before commitment:** the rescue preview weighs the repair or assignment cost against the work's value and the days left on the TTL, all before the confirm.

## Progression and unlocks

- **New player:** a paused card with its reason and a repair button.
- **First overdue:** the bump chip and its cap.
- **Mid game:** the TTL bar and Night recap entries.
- **Later:** managing several paused jobs against a repair queue.

## Failure and recovery

- "This job was auto-cancelled after 7 paused days. Partial work and costs are in the journal." -> the record stays readable.
- "The priority bump is capped - waiting longer won't raise it further." -> the chip shows the cap.
- "This machine is still broken. Repair it before resuming." -> the repair action is inline.
- "This order isn't paused." -> the current status and legal verbs are shown.
- Every refusal leaves the card unchanged and is kept in the journal.

## Workers and automation

A pause is often a crew or machine problem: the card names the missing operator or broken machine, and repairing or assigning clears it. The nightly bump and auto-cancel are automation, and the recap attributes each to the pass that did it. Crew hours held by a paused order are shown so the player can weigh a rescue against the wait.

## Accessibility and comfort

- Paused, overdue and bumped are icon plus text; the TTL bar has a text equivalent ("3 of 7 days").
- Day counts and priorities use tabular figures with units.
- The rail is keyboard-navigable; each card announces status, counter and next action.
- Reduced motion: counters update as text; no ticking animation is required.
- Sound is opt-in: a soft warning at one day left and a calm receipt tone on auto-cancel.
- Keyboard: the rail is a list, Tab moves card to card, Enter opens a card, Repair / Assign / Resume / Cancel are reachable in order, and Escape closes the card and returns focus to the same card.
- At 360 px the TTL bar, priority chip and overdue horizon stack under the card title with no horizontal overflow, and each action button meets the 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows a broken machine or missing crew stops work.
- **Likely misconception:** "Paused work waits forever" or "Overdue work eventually jumps to the front." The TTL and the bump cap correct both.
- **First success:** repairing a machine and resuming a job before its TTL.
- **Teaching order:** pause reason -> TTL counter -> repair/resume -> overdue bump -> cap -> auto-cancel receipt.
- **Safe practice:** Practice mode; a cancelled job's record stays and the field can be replanned.

## Usability risks

- **The TTL is invisible until it fires** - prevention: the counter is on the card from the first paused day; recovery: the recap explains the cancel and the journal keeps the record.
- **The bump is unbounded** - prevention: the chip shows the cap and the recap says "cap reached"; recovery: the priority history is inspectable.
- **A generic cancel bypasses the rules** - prevention: player cancel and auto-cancel are visually distinct; recovery: the history attributes each.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days; recovery: if unavailable, show the pause day only.
- **Resume is disabled with no visible reason** - prevention: the button names the blocker ("machine still broken", "no operator"), inline with repair and assign; recovery: fixing the blocker re-enables it.
- **A missing bump reads as no bump** - prevention: the chip shows "base priority 5" plus "bump not available" when unpublished, never just 5; recovery: the priority history lists what was applied.

## Emotional experience and pacing

- **Before:** mild pressure - a clock is running.
- **During:** agency while weighing repair versus release.
- **After:** relief on a rescue; acceptance on a fair cancel.
- **Peak and ending:** the peak is the last-day rescue; the ending is a clear rail. Remove guilt from letting a low-value job go.

## Juice and feedback moments

- **One day left** (level 1): the TTL chip turns urgent with a text warning; reduced motion: static warning; sound: one soft tick, opt-in.
- **Priority bump** (level 1): the chip increments once and stops at the cap; reduced motion: instant value; sound: none.
- **Rescue** (level 2): the pause reason clears and the job returns to the queue; reduced motion: instant return; sound: a short relief chime, opt-in.

## Open questions

- Should the player be able to extend a TTL, and what would that teach about deadlines?
- Is the bump cap best shown as a number or as a "no more push" message?
- Should auto-cancel keep partial work on the field?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A paused order cancels at its TTL bound and not before.
- [ ] The nightly priority bump never exceeds its cap.
- [ ] An overdue order cancels at its horizon with a receipt.
- [ ] A still-in-TTL order resumes after repair or assignment.
- [ ] Counters and bumps come from the engine or show an honest unavailable state.
- [ ] No raw order id, tool name or JSON appears on a player surface; the job reads by field and reason, with its id only in the details disclosure.
- [ ] The TTL bar, priority chip and bump cap each have a unit-labelled text equivalent ("3 of 7 days", "5 + 1 (max +2)").
- [ ] Repair, assign, resume and cancel each preview their cost and status change and end in a receipt; auto decisions are receipted in the Night recap.
- [ ] A test names the bound behaviour: the nightly bump stops at its cap and a paused order cancels at its TTL, not one day before.

## Core dependencies (out of scope)

- The engine owns the paused TTL, the bump cap, the overdue horizon and the auto decision; the UI displays them.
- Night-pass scheduling of bumps and cancels is engine behavior; the recap attributes it.
- Repair and operator assignment are other systems; the card only shows their result.
