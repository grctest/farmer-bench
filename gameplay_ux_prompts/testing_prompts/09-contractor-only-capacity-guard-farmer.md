# Contractor-only capacity-guard farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md`. Focus: the Guided Farm experience of farming a full season with no machinery of your own, entirely through booked contractors - and whether that path is actually usable.

## Player fantasy

You are the farmer with no shed and no iron: your capital is your cash, your reputation and your planning. The fantasy is *the hired season that works*: you quote, you book, you respect the windows, you eat one cancellation, and the crop still gets planted, sprayed and harvested - with every slot, rate and penalty visible enough that the plan is yours.

## Goals

- **Quotes are honest**: a contractor rate is shown with what it covers (operation, crew-days, window) before booking, and a stale quote is labeled as stale.
- **Bookings do not overlap**: a booking for a crew already committed is refused with the conflicting window, and the posting appears once in the ledger.
- **Capacity is contractor capacity**: the action capacity view reflects booked contractor slots rather than owned machines, and truck-slot bounds are still respected.
- **Cancellation is priced**: cancelling charges the penalty exactly once and frees the slot, and the receipt shows both.
- **Reputation moves capacity**: standing changes the adjusted capacity percentage, and the reputation panel shows the before and after.
- **Custom work completes like own work**: a hired work order settles into the crop state through the same completion path, with the same quality rules.
- **No operation is impossible**: if any field operation cannot be done by any contractor even when capacity exists, that dead end is reported, not worked around by buying a machine.

## Where it appears

- **Guided Farm:** the Contractor desk (quote list, booking calendar, capacity meter), the Equipment desk's empty state ("no machines - everything is hired"), the Reputation card, and the season planner's operation list.
- **Manual:** `get_contractor_rate`, `hire_contractor`, `cancel_contractor_booking`, `get_action_capacity`, `get_reputation` - brief.
- **AI cockpit:** the booked calls, the penalty postings, and the capacity read - brief.

## Core loop

1. **Notice** the next operation due and the quote for it, with the available windows.
2. **Choose** a contractor and a window that does not overlap an existing booking.
3. **Confirm** with a preview of the rate, the crew-days, the deposit if any, and the cancellation penalty.
4. **See** the booking on the calendar, the capacity meter drop, and the posting in the ledger.
5. **Plan** the following operations against the remaining contractor slots, and cancel deliberately when the weather changes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Get a quote | Contractor desk | operation, field | rate and window, or a stale label |
| Book a contractor | Contractor desk | quote, window | booked, capacity used, posting made |
| Try an overlapping booking | Contractor desk | quote, window | refused with the conflict shown |
| Read capacity | Contractor desk | date | contractor slots and truck-slot bounds |
| Cancel a booking | Booking detail | reason | penalty charged once, slot freed |
| Read reputation | Reputation card | - | standing and the adjusted capacity percent |
| Trace a hired work order | Work orders | order | the same completion path as own machine work |
| Report a dead end | Operation list | operation | an operation no contractor can perform |

- **Control specificity:** booking picks an operation from the due list, a contractor from those who can perform it, and a window from the free slots on the calendar - the calendar is a real grid of days and phases, not a text field, and there is no JSON input.
- **Bounds, units and defaults:** the window defaults to the first free slot, capacity is shown in crew-days used and left, and the deposit and penalty are dollar lines inside the preview, not footnotes.
- **Picker over id:** contractors, fields and operations are chosen by name and capability, and a quote is selected from the quote list with its rate and staleness, never by a quote id.

## Screens and panels

- **Contractor desk:** operations due with their quotes, a small calendar of booked and free windows, and a capacity meter in crew-days.
- **Booking preview:** rate, crew-days, window, the deposit line if any, the cancellation penalty, and the field it serves.
- **Conflict card:** "This window overlaps a spraying booking on field 3. The next free slot is Midday, day 18." with the calendar.
- **Cancellation receipt:** the penalty amount, the freed slot, and the new capacity.
- **Reputation card:** the standing, the direction of its last change, and the capacity percentage it produces.
- **Dead-end report:** the operation, the days tried, the contractors asked, and a "this is a finding" note.
- **Empty equipment state:** "You own no machines. Work is hired from the Contractor desk." with the first action.
- **Empty booking list:** "No bookings yet. Quotes appear when an operation is due."

## Feedback and consequences

- **Before commitment:** the preview names the rate, the window and the penalty; a stale quote is dimmed with a refresh action.
- **After commitment:** the calendar slot fills, the capacity meter drops, and the ledger posting is linked.
- **Warnings:** a quote about to go stale, a window with one slot left, a cancellation penalty larger than the deposit.
- **Never hide:** a partial booking, a penalty already charged, or a capacity number the engine does not publish - the last stays "unavailable", never a guess.
- **In-dialog receipt:** a booking or cancellation keeps its receipt - slot, crew-days, posting, deposit or penalty - until dismissed, with a link to the ledger line and an "book the next operation" button.
- **Deal visible before commitment:** the booking preview is the deal: rate, crew-days, window, deposit, cancellation penalty and the capacity left after, all on one block above the confirm button.

## Progression and unlocks

- **Day 1:** one operation, one quote, one booking, so the calendar and the meter are learned before a full season.
- **Early:** overlapping windows and the first deliberate cancellation.
- **Mid:** reputation moves and capacity changes; multi-operation days.
- **Later:** a full season entirely hired, with the dead-end check as the final exam.
- **Across years:** the reputation history explains why capacity grew or shrank.

## Failure and recovery

- "This contractor is already booked in that window. Try Midday on day 18 or field 2's slot on day 19." -> the calendar.
- "This quote expired at the last phase change. Refresh it for the current rate." -> refresh.
- "Cancelling costs $X (the penalty). The slot will be free immediately." -> cancel or keep.
- "No booking for this operation exists, but the crop is ready. Book before the window closes on day 20." -> book.
- "No contractor can perform this operation in this scenario. This has been flagged." -> the report.
- Every refusal keeps the selected operation and window.

## Workers and automation

Crew-days are the currency: the desk shows how many crew-days a booking consumes and who the contractor brings. The player's own crew, if any, appears as an alternative capacity source with its own cost, so the choice between hiring and using the crew is visible.

## Accessibility and comfort

- Keyboard path through the quote list and the calendar; focus returns to the operation after a conflict.
- Status is icon + text + color: quoted, booked, cancelled, stale.
- Rates in currency, capacity in crew-days, windows as date and phase words.
- Reduced motion: the calendar slot fills instantly; no sliding animation.
- The contract's terms are readable text, not only a table.
- Keyboard path: quotes are a list, the calendar days are arrow-navigable with the phase as a second axis, Enter books the focused slot, and Escape closes the booking dialog returning focus to the quote.
- At 360 px the calendar becomes a day list grouped by date instead of a 7-column grid, the preview lines wrap with their units, and no element crosses the viewport; axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** work can be done by someone else for a price, and a booking reserves a time.
- **Likely misconception:** that hiring is unlimited if you have money. The correction: capacity is crew-days, and the meter shows the limit.
- **First success:** book a planting, watch the capacity meter drop, and see the crop planted through the normal completion path.
- **Teaching order:** quote -> book -> conflict -> capacity -> cancel -> reputation.
- **Safe practice:** Practice mode with a small field and a forgiving calendar; cancellations are allowed and their cost is previewed.

## Usability risks

- **A capacity is believed that the contractor cannot supply** - prevention: the meter and the truck-slot bound are shown together; recovery: the conflict card names the limit.
- **A quote is trusted but the posting differs** - prevention: the rate is shown before and reconciled after; recovery: the ledger receipt is linked.
- **A cancellation penalty is a surprise** - prevention: it appears in the booking preview; recovery: the receipt shows it once.
- **A dead end is mistaken for bad luck** - prevention: the report says "no contractor can do this", not "try again"; recovery: it is flagged as a finding.
- **A busy window is simply greyed out** - prevention: each unavailable slot carries its conflict in text ("booked: spraying, field 3") and the next free slot is named; recovery: one click moves the selection to it.
- **A stale quote is booked as current** - prevention: a stale quote is dimmed with the word "stale - refresh" and its old rate struck through, never silently used; recovery: refreshing re-quotes in place.

## Emotional experience and pacing

- **Before:** a lean, scrappy confidence - no iron, but a plan.
- **During:** careful scheduling, a little tension as windows close.
- **After:** pride when the hired season completes; a fair sting when a cancellation costs money.
- **Peak and ending:** the peak is a harvest completed entirely by hired crews; the ending is the season's books showing the true cost of hiring.

## Juice and feedback moments

- **Booking confirmed** (level 2): the calendar slot fills and the capacity meter settles; reduced motion: instant fill; sound: one soft stamp, opt-in.
- **Conflict refused** (level 1): the conflicting window is outlined with a text reason; reduced motion: static outline; sound: none.
- **Cancellation posted** (level 2): the penalty line appears once and the slot clears; reduced motion: final state; sound: none.
- **Season completed on hired work** (level 3): the summary settles with operations, spend and the reputation change; reduced motion: static summary; sound: quiet completion, opt-in.

## Open questions

- Is a contractor-only season a viable mode or only a stress test?
- Should reputation decay, and how fast?
- How much of the calendar should be a real calendar versus a list of windows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A quote shows its rate, scope and staleness before booking.
- [ ] An overlapping booking is refused with the conflicting window.
- [ ] Capacity reflects contractor slots and still honors truck-slot bounds.
- [ ] A cancellation charges its penalty exactly once and frees the slot.
- [ ] Reputation changes are reflected in the capacity percentage with before and after.
- [ ] A hired work order completes through the same crop path as an owned machine.
- [ ] Any operation impossible for all contractors is reported as a finding, not routed around.
- [ ] No contractor id, quote id or tool name appears on the desk; operations, contractors and windows are picked by name and capability.
- [ ] Every rate and capacity number carries its unit (dollars, crew-days) and an unpublished capacity reads "unavailable", never zero.
- [ ] The booking preview shows rate, crew-days, window, deposit, penalty and capacity after before confirm; the receipt repeats them.
- [ ] An overlapping slot is disabled with its conflict in text and the next free slot offered, and the default window is never a conflicting one.
- [ ] The booking dialog is keyboard-complete, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Contractor pools, quoted rates, capacity and penalties are engine contractor authority; the UI displays them.
- Scheduler capacity and truck-slot bounds are scheduler behavior; the UI shows the result.
- Reputation and neighbour standing are engine authority; the UI shows the adjusted percentage.
- Crop completion from a work order is engine crop authority; the UI never settles it itself.
