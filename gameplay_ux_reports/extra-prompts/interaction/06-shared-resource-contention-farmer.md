# One contractor pool, many enterprises - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/06-shared-resource-contention-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Contractors desk already reads the published weekly pool, quotes and bookings per service, but the pool never appears as one shared resource that enterprises draw down, and the engine's `cancel_contractor_booking` has no player-facing path.

## What the prompt asks for

- **One bounded pool:** every enterprise booking draws from the same weekly crew-day pool, and total bookings never exceed it.
- **Visible drawdown:** the remaining pool updates after each booking and is shown before the next one.
- **Week independence:** a later week has its own pool; committed days are never freed by looking at another week.
- **Consistent penalties:** cancelling forfeits the same rate whatever enterprise made the booking.
- **Quote before commit:** the weekly rate and the cancellation penalty appear in the booking preview.
- **Honest refusals:** an oversubscribed booking is refused with the remaining days and the next week that can take it.
- **Contractor card:** the Farm board shows the weekly pool, the booked share and the next available week per service.
- **Enterprise badges:** enterprise cards show their "contractor booked" state.
- **Cancellation dialog:** booking summary, penalty rate and amount, and what remains of the pool afterwards.
- **Bounded input:** crew days is a whole-number stepper (1 to the remaining pool, defaulting to the job's need) with a "crew days" unit and "(of N free)" beside it.
- **Pickers, not ids:** enterprise, service and week are pickers, and a booking row carries its own Cancel.
- **Receipts:** the booking or cancellation ends on an in-dialog receipt with "Book more" / "Done".
- **Accessibility:** pool bars carry text and a booked/free pattern, weeks read "Week 24" with dates, and keyboard/360 px paths hold.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One bounded pool visible | partial | partial | partial | Weekly `Pool` and `Left` columns in `contractor-desk.tsx:410-436, 486-491`; the engine enforces the cap in `hire-contractor.ts:171-186` |
| Drawdown before/after a booking | no | no | no | The table is a snapshot; the wizard preview has no pool-before -> pool-after line (`contractor-booking-wizard.tsx:113-146`) |
| Week independence | partial | partial | partial | Week column plus a 14-day `CalendarStrip` (`contractor-desk.tsx:555-592`); no per-week explanation of what a booking holds |
| Consistent cancellation penalty | partial | partial | partial | The wizard prints 25% of its own estimate (`contractor-booking-wizard.tsx:131-134`); the booking view carries `cancellationPenaltyCents` (`protocol.ts:1535`) |
| Quote before commit | partial | partial | partial | Estimate ticket (`contractor-plan.ts:48-69`); quote age is explicitly "not published" (`contractor-booking-wizard.tsx:126-130`) |
| Honest refusal with next week | partial | partial | partial | `CONTRACTOR_UNAVAILABLE` copy (`language.ts:146-147`); the next-week line exists only in the desk table (`contractor-desk.tsx:502-509`) |
| Pool bar per service | no | no | no | No bar or segmented component; only table columns and the calendar |
| Enterprise booking badge | no | no | no | `ContractorBookingView` carries `fieldId` and `service`, no enterprise (`protocol.ts:1520-1545`); farm cards have no contractor badge (`farm-board.tsx:530-572`) |
| Cancellation dialog | no | no | no | `cancel_contractor_booking` exists (`tool-codes.ts:107-108`) but is absent from the action catalog (no match in `src/_astro/src`) |
| Booking list with crew days, week, rate, status | partial | partial | partial | Grouped record list with a `metaFor` line (`contractor-desk.tsx:353-395`); full fields only after selecting a row (`contractor-desk.tsx:165-217`) |
| Crew-day stepper bounded by the pool | no | no | no | `hire_contractor` takes service/field/startDay/bookOnly (`action-fields.ts:667-672`); crew days are `ceil(acres/10)` in the engine (`hire-contractor.ts:497`) |
| Full week disabled with a reason | no | no | no | `contractorWeekChoices` filters past weeks only (`contractor-plan.ts:38`); the week button shows "% left" but stays enabled (`contractor-booking-wizard.tsx:232-241`) |
| In-dialog receipt | partial | partial | partial | Generic action receipt (`action-dialog.tsx:86, 443`), not a pool-specific receipt |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- The Contractor card lives in Office > Contractors (`office-dialog.tsx:168-174, 273`), not on the Farm board, so the shared pool is not visible where enterprises compete for it.
- The quote table is the only place the pool is readable; there is no pool bar, no booked/free segment and no per-service visual.
- The week step never disables a fully booked week and never jumps to the next week that can take the booking; the list keeps every future week (`contractor-plan.ts:38`).
- The wizard's penalty is computed as 25% of the UI's own estimate (`contractor-booking-wizard.tsx:133`) while the engine's `cancellationPenaltyCents` is already on the booking projection (`protocol.ts:1535`).
- No cancellation path exists: the engine tool (`tool-codes.ts:108`) is not in `action-catalog.ts`, so the cancel row action and the forfeit preview cannot be reached.
- Bookings carry no enterprise identity (`protocol.ts:1520-1545`), so "same penalty for every enterprise" cannot be compared and the enterprise badge has nothing to bind to.
- `bookingsRemainingCapacityPct` is published (`protocol.ts:1564`) but no component reads it.
- The selected-booking panel's "Quote vs settled" line is a status regex (`contractor-desk.tsx:178-214`), not the engine's settlement state.

## Proposed UX

- **Contractor card on the Farm board**, one block per service: a stacked pool bar (booked segment with its crew-day count, free segment), the text line "Week 24 · 14 of 24 free", and a chip for the next week with capacity. This is the one surface that makes contention visible.
- **Booking flow, step by step:**
  1. The player taps the Contractor card or an enterprise's "book crew" chip; the sheet opens with that enterprise preselected.
  2. Service picker fed by quoted services, each row showing rate/acre and free days.
  3. Week picker as a horizontal list: "Week 24 · starts day 162 · 14 free · $18/ac". A full week is disabled with "fully booked - next free: week 25" and one tap jumps there.
  4. Crew-day stepper bounded to the remaining pool, defaulted to the engine's need for the selected acres, labelled "crew days" and "(of 14 free)".
  5. Review block: rate/acre x acres = quote, pool 24 -> 10, this booking's cancellation penalty, and quote age ("quoted this turn" or "age not published").
  6. Confirm -> the same sheet becomes a receipt: booked days, week, rate, total and pool remaining, with "Book more" and "Done".
- **Cancellation:** a Cancel action on each booking row opens a dialog with the booking summary, the penalty rate and amount, and "The pool does not refill this week - 10 days stay booked". "Keep booking" is the default; "Cancel and forfeit $160" is the destructive action.
- **Enterprise badges:** each enterprise or field card shows a small crew tag with its booked days for the current week.
- **Empty state:** "No contractor booked. Week 24 has 24 crew days unused."
- **Refusal stays in the form:** "Only 3 crew days remain this week. Nothing was booked. Week 25 has 22 free." with a jump button, so nothing is retyped.

## Data and server needs

- `ContractorDeskView` already supplies `poolCrewDays`, `bookedCrewDays`, `availableCrewDays`, `remainingCapacityPct`, `nextWeekWithCapacity`, `bookingsRemainingCapacityPct` and per-booking `crewDays` and `cancellationPenaltyCents` (`protocol.ts:1498-1566`); the pool bar and penalty preview need no new engine field.
- Add `enterpriseId` (or derive it from the booked field's enterprise) to `ContractorBookingView` so badges and the penalty comparison group by enterprise.
- Expose `cancel_contractor_booking` in `action-catalog.ts` with a `bookingId` picker fed from `desks.contractor.bookings`; the tool is already registered (`tool-codes.ts:107-108`).
- A quote timestamp (or an explicit "quoted at tick N") is needed before the UI can replace "quote age: not published" (`contractor-booking-wizard.tsx:126-130`).
- The week's `startDay` is derived in the UI as `weekIndex * 7 + 1` (`contractor-plan.ts:25`, `contractor-desk.tsx:469`); if the engine's week calendar can differ, publish it instead of recomputing.

## Accessibility

- The week strip is a list of buttons, not a colour strip; a fully booked week keeps its text reason.
- The pool bar repeats its value in text ("14 free of 24 crew days") and uses a pattern as well as colour for booked vs free; its accessible name matches the visible text.
- Money and crew days carry units and tabular figures (the quote table already uses `tabular-nums`, `contractor-desk.tsx:405`).
- Weeks read "Week 24" with the start date beside them, never a bare index.
- The remaining-pool line sits directly above Confirm in reading order, so a screen reader hears the bound before the action.
- 360 px: the week strip scrolls inside its own region (`CalendarStrip` is `overflow-x-auto`, `game-ui.tsx:656`) while the page never overflows; the booking form stacks to one column.
- Week buttons, Cancel and Confirm are 44 px targets (the current week buttons are `px-2 py-1 text-xs`, under that); axe is clean with the booking and cancellation dialogs open.
- Reduced motion: the pool bar snaps, with no count-down animation.

## Player mental model and learnability

- **Prerequisites:** the player knows hired crews are a paid service and that a booking reserves a future week.
- **Likely misconception:** each enterprise has its own contractor. The card must show the same pool dropping when any enterprise books.
- **First success:** two enterprises booking in one week while the bar stays under the cap.
- **Teaching order:** pool -> first booking -> second booking bounded -> cross-week -> cancellation cost.
- **Safe practice:** Practice mode with a half-empty week; cancelling a cheap booking teaches the forfeit.

## Usability risks

- **Oversubscription by repeated booking** - prevention: the remaining-pool line in the form and the bar; recovery: the refusal names the remaining days and the next week.
- **A later week looks like it frees this week** - prevention: each week row shows its own pool; recovery: a "crew days are per week" note in the week step.
- **Penalty surprise on cancel** - prevention: the cancel dialog shows the forfeit first; recovery: "Keep booking" is the default button.
- **The wizard's 25% is not the engine's penalty** - prevention: read `cancellationPenaltyCents` from the booking; recovery: the receipt repeats the posted amount.
- **A full week looks like a broken picker** - prevention: a disabled row with a reason and a jump; recovery: one tap to the next week with capacity.

## Emotional experience and pacing

- **Before:** the pressure of a peak week with two enterprises wanting the same crew.
- **During:** the pleasure of balancing enterprises against one honest pool.
- **After:** relief that the plan fit, or a clear-eyed acceptance of the forfeit.
- **Peak and ending:** the peak is a full week where every booked day is used and no enterprise was shorted; the ending is the season booking history with no unexplained penalty. Remove the suspicion of hidden overselling.

## Juice and feedback moments

- **Booking committed** (level 2): the pool bar shortens and the enterprise badge lights with its crew-day count; reduced motion: instant change; sound: short stamp, opt-in.
- **Pool exhausted** (level 1): the bar reaches zero and the next-week chip appears; reduced motion: static; sound: none.
- **Cancellation settled** (level 2): the forfeit posts as one line and the week's segment stays greyed; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the player see the neighbour-driven booked share, or only their own bookings plus the free remainder?
- Is a 25% forfeit understandable without a worked example in the cancellation dialog?
- Should a full week offer "book next week instead" automatically, or make the player choose?

## Acceptance criteria

- [ ] A student can book and cancel a contractor window without reading a tool name or JSON.
- [ ] The sum of bookings across enterprises for a week never exceeds that week's pool, and the bar and table show the same numbers.
- [ ] The remaining pool is shown before a booking and updated after it, on the card and in the form.
- [ ] The cancellation dialog shows the engine's penalty before confirm, and the same rate appears for every enterprise.
- [ ] A refused booking names the remaining days and the next week that can take it, and keeps the form filled.
- [ ] The crew-day input is bounded, unit-labelled and defaulted; week, service and enterprise are pickers.
- [ ] The review shows rate, total, pool before -> after and this booking's penalty; the receipt stage appears in the dialog.
- [ ] Full weeks are disabled with a reason, and one tap jumps to the next week with capacity.
- [ ] At 360 px the week strip scrolls without page overflow, controls are 44 px, and axe is clean with both dialogs open.
- [ ] A test names the cap: two enterprises book in one week under the pool, and a third over-cap booking is refused with the next-week pointer.

## Core dependencies (out of scope)

- Pool size, weekly variation, neighbour demand and rate movement are engine-owned (`hire-contractor.ts:171-186`, `engine/contractor-capacity.ts`); the UI displays them.
- Crew days per booking are engine-derived from acres (`hire-contractor.ts:497`), so a player-editable crew-day stepper needs an engine input first.
- The booking acceptance rule and the cancellation penalty are engine-owned; the UI mirrors the quote and the receipt.
- Contractor work orders entering the scheduler are engine state; the UI only tags them as external.
