# One contractor pool, many enterprises - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/06-shared-resource-contention-farmer.md`. Focus: contractor bookings for several enterprises draw on one shared weekly crew-day pool, and cancellation penalties are the same for everyone.

## Player fantasy

Harvest is close, and two of your enterprises both want the contractor in the same week. You are the dispatcher: you see the shared pool, you decide who gets the crew days, and you know exactly what cancelling costs before you do it. The pool should behave like a real shared resource - bounded, weekly, honest - and never like a vending machine that quietly oversells.

## Goals

- **One bounded pool:** every booking from every enterprise draws from the same weekly crew-day pool, and total bookings can never exceed it.
- **Visible drawdown:** the remaining pool updates after each booking and is shown before the next one.
- **Week independence:** a later week has its own pool; committed days are never freed by looking at another week.
- **Consistent penalties:** cancelling a booking forfeits the same rate whatever enterprise made it.
- **Quote before commit:** the weekly rate and the penalty are shown in the booking preview.
- **Honest refusals:** a booking that would oversubscribe the pool is refused with the remaining days and the next week that can take it.

## Where it appears

- **Guided Farm:** the **Contractor** card on the Farm board (weekly pool, booked share, next available week); the enterprise cards' "contractor booked" badges; the cancellation dialog.
- **Manual:** `hire_contractor`, `book_contractor`, `cancel_contractor` forms with a week picker and a pool readout.
- **AI cockpit:** each booking with requested crew days, remaining before/after, and the penalty charged on cancel.

## Core loop

1. **Notice** the Contractor card: "Week 24: 14 of 24 crew days free - combining".
2. **Choose** an enterprise job and open the booking form; it shows the days needed, the quote and the remaining pool after booking.
3. **Confirm** after the preview names the rate, the crew-day deduction and the cancellation penalty.
4. **See** the pool drop, the booking receipt, and the enterprise badge.
5. **Plan** whether to wait for next week or cancel something; the cancel dialog shows the exact forfeit first.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the pool | Contractor card | Week, service | Free crew days, booked share, quote |
| Book contractor work | Booking form | Enterprise, service, crew days, week | Reservation deducted from the pool |
| Repeat booking | Contractor card > Book more | Same week | Bounded by remaining days |
| Book a later week | Week picker | Next week | Independent pool for that week |
| Cancel a booking | Booking row > Cancel | Booking id | Penalty previewed, then forfeited |
| Compare enterprises | Pool detail | Two bookings | Same penalty rate shown side by side |

## Screens and panels

- **Contractor card:** a week strip with the pool bar per service (combining, spraying, hauling, tiling), a booked-share segment and a free segment.
- **Booking form:** enterprise, job, crew days requested, quote, remaining after booking, and a warning when the request exceeds the pool with the next week that can absorb it.
- **Booking list:** per enterprise, with crew days, week, rate and status (committed, used, cancelled).
- **Cancellation dialog:** booking summary, penalty rate, penalty amount and what remains of the pool after cancelling.
- **Empty state:** "No contractor booked. The pool for this week is full and unused."

## Feedback and consequences

- **Before commitment:** the rate quote, the crew-day deduction and, for a cancel, the exact forfeit.
- **After commitment:** a receipt and journal line "Booked 4 crew days for Livestock in week 24 - 10 remain."
- **Oversubscription:** "Only 3 crew days remain this week. Nothing was booked. Week 25 has 22 free."
- **Cancellation:** "Cancelled: $160 forfeited (25% of $640). The pool does not refill for this week."
- **Never hide:** that a quote is a quote until the booking settles, or that neighbouring demand can move the rate.

## Progression and unlocks

- **New player:** one service and one enterprise; the card is a single bar.
- **Early:** a second enterprise competes for the same pool, teaching the shared-resource idea.
- **Mid:** cross-week booking and cancellation costs.
- **Later:** the student plans a peak week across three enterprises and compares a "book everything" strategy with a staged one.
- The week strip grows as the season moves; old weeks are shown as history.

## Failure and recovery

- "The contractor is fully booked this week. Next week with capacity: 25." -> a one-tap jump to that week.
- "This booking is locked and was cancelled before use - 25% is forfeited." -> the penalty is shown in the receipt and the pool history.
- "This booking belongs to another enterprise." -> the booking list filters by enterprise; no cross-enterprise edits.
- Every refusal keeps the form filled in, so the player can adjust days or week without retyping.

## Workers and automation

- Contractor crew days are separate from your own crew and machines; the Contractor card explains the difference in one line and the Capacity card does not count them as your own slots.
- Bookings appear as external work orders in the queue with a contractor tag, so the player sees when they will run.
- No automation books contractors; at most it proposes a booking in the plan for the player to confirm.

## Accessibility and comfort

- Pool bars carry numbers in text ("14 free of 24") and a pattern for booked vs free.
- Weeks are written as "Week 24", not an internal index; dates are shown alongside.
- Money and crew days use units and tabular figures.
- Keyboard: the week strip is a list of buttons; the booking form's remaining-pool line is announced before the submit button.
- Reduced motion: the bar snaps; no counting animation.
- Plain copy: "oversubscribe" never appears; the player reads "the crew is already fully booked that week".

## Player mental model and learnability

- **Prerequisites:** the student knows contractor crews are hired help shared across jobs.
- **Likely misconception:** each enterprise has its own contractor. The shared pool bar must visibly drop when any enterprise books.
- **First success:** two enterprises booking in one week while the pool total stays under the limit.
- **Teaching order:** pool -> first booking -> second booking bounded -> cross-week -> cancellation cost.
- **Safe practice:** Practice mode with a half-empty week; cancelling a cheap booking teaches the penalty.

## Usability risks

- **Oversubscription by repeated booking** - prevention: the remaining-pool line in the form and the pool bar; recovery: the refusal names the remaining days.
- **A later week looks like it frees this week** - prevention: the week strip is explicit per week; recovery: a tooltip "crew days are per week".
- **Penalty surprises on cancel** - prevention: the cancel dialog always shows the forfeit first; recovery: a keep booking option.
- **Penalty differs by enterprise without reason** - prevention: the same rate is printed on every booking row; recovery: a compare action that shows both penalties side by side.

## Emotional experience and pacing

- **Before:** the pressure of a peak week.
- **During:** the pleasure of balancing enterprises against one honest pool.
- **After:** relief that the plan fit, or a clear-eyed accept of the cancellation cost.
- **Peak and ending:** the peak is a full week where every booked crew day is used and no enterprise was shorted; the ending is the season booking history with no unexplained penalty. Remove the suspicion of hidden overselling.

## Juice and feedback moments

- **Booking committed** (level 2): the pool bar shortens and the enterprise badge lights with the crew-day count; reduced motion: instant change; sound: short stamp, opt-in.
- **Pool exhausted** (level 1): the bar reaches zero and the next-week button appears; reduced motion: static; sound: none.
- **Cancellation settled** (level 2): the penalty posts as a single line and the pool segment stays greyed for the week; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the player see the neighbour-driven booked share, or only their own bookings plus the free remainder?
- Is the 25% cancellation rate understandable without a comparison, and should the dialog show a worked example?
- Should a full week's refusal offer an automatic "book next week instead" or require the player to choose?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The sum of bookings across enterprises for a week never exceeds that week's pool.
- [ ] Each week's remaining pool is shown before a booking and updated after it.
- [ ] Cancelling a booking shows the penalty before confirm and applies the same rate to every enterprise.
- [ ] A booking refused for lack of capacity names the remaining days and the next week that can take it.

## Core dependencies (out of scope)

- Pool size, weekly variation, neighbour demand and rate movement are engine-owned; the UI displays them.
- The booking acceptance rule and cancellation penalty are engine-owned; the UI mirrors the quote and receipt.
- Contractor work orders entering the scheduler are engine state; the UI only tags them as external.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
