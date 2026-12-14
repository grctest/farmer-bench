# One contractor pool, many enterprises - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/06-shared-resource-contention-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Office contractor desk quotes per-service weekly pools with capacity and crew days and the booking wizard states the 25% penalty, but there is no shared-pool bar across enterprises, no booking row that shows its share, no cancellation dialog, and an oversubscribed booking is still explained only as "Contractor unavailable."

## What the prompt asks for

- **One bounded pool:** every booking from every enterprise draws from the same weekly crew-day pool and total bookings never exceed it.
- **Visible drawdown:** the remaining pool updates after each booking and is shown before the next one.
- **Week independence:** a later week has its own pool; looking at another week never frees committed days.
- **Consistent penalties:** cancelling forfeits the same rate whatever enterprise made the booking.
- **Quote before commit:** the weekly rate and the cancellation penalty appear in the booking preview.
- **Honest refusals:** an oversubscribed booking is refused with the remaining days and the next week that can take it.
- A **Contractor card** on the Farm board with weekly pool, booked share and next available week.
- **"Contractor booked"** badges on enterprise cards.
- A **booking list** per enterprise with crew days, week, rate and status.
- A **cancellation dialog** with booking summary, penalty rate and amount, and the pool left after cancelling.
- An **empty state**: "No contractor booked. The pool for this week is full and unused."
- Accessibility: pool bars with text numbers and a booked/free pattern, "Week 24" wording, units and tabular figures, the remaining-pool line announced before submit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One bounded weekly pool per booking | partial | partial | no | `contractorWeekQuote` builds a per-service pool and NPC booked share (`src/farmbench/engine/contractor-capacity.ts:311-343`); `contractorAdjustedRemainingPct` adds the farm's own bookings (`:440-453`); `bookContractor` caps the request at the physically free days (`:385-396`) |
| Visible drawdown after each booking | partial | partial | no | The quote table's Crew days column reads `availableCrewDays ?? poolCrewDays` (`src/_astro/src/game/crew-plan.ts:87-96`); the capacity calendar marks booked and open days (`contractor-desk.tsx:477-514`) |
| Week independence | partial | partial | no | Week rows are filtered to future weeks per service (`src/_astro/src/game/contractor-plan.ts:16-40`); the calendar recomputes capacity per week (`crew-plan.ts:146-164`) |
| Same penalty for every enterprise | partial | partial | no | Engine-wide `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts:102`) and `cancellationPenaltyCents` (`:456-467`); per-booking `cancellationPenaltyCents` is published (`protocol.ts:908`) but nothing compares two bookings |
| Quote before commit | partial | partial | partial | The wizard quotes rate/acre, capacity left and a 25% penalty estimate (`contractor-booking-wizard.tsx:106-133`; `contractor-plan.ts:47-69`); the action dialog then requires Review before "Do it" (`action-dialog.tsx:133-151`) |
| Honest oversubscription refusal | no | no | no | The engine returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` and `remainingCapacityPct` (`contractor-capacity.ts:283-291`, `:425-430`; `hire-contractor.ts:516-527`), but `explainCode` falls back to "Contractor unavailable." (`language.ts:32-38`) and the outcome banner never renders those details (`outcome-banner.tsx:90-120`) |
| Contractor card on the Farm board | no | no | no | The board renders fields, herds and buildings only (`farm-board.tsx:120-321`); the contractor desk is a tab inside the Office dialog (`office-dialog.tsx:207`) |
| Enterprise "contractor booked" badges | no | no | no | No enterprise strip or enterprise card exists in the dashboard |
| Booking list with week, rate, status | partial | partial | no | Bookings are grouped by record kind (`contractor-desk.tsx:343-385`); `metaFor` prints status, cap and week/day (`:108-116`); `ContractorBookingView` carries weekIndex, crewDays, rate, penalty and status (`protocol.ts:893-910`) |
| Cancellation dialog with exact forfeit | no | partial | partial | Cancel is only `cancel_contractor_booking` in the specialist registry (`machinery.ts:1994`); the Guided catalog has only `hire-contractor` (`action-catalog.ts:510-514`); the penalty appears in alerts text (`observe-alerts.ts:2700`) |
| Pool-level empty state | no | no | no | Only per-panel text exists: "No contractor quotes published yet." (`contractor-desk.tsx:388-391`) and "No contractor bookings or service records match." (`:350-353`) |
| Pool bar with numbers and pattern | partial | partial | no | The capacity calendar is a day strip with booked/open markers (`contractor-desk.tsx:504-511`), not a booked/free pool bar |

## Gaps

- The Contractor surface is buried one level down: the player must know to open Office and pick "contractors" (`office-dialog.tsx:207`) before seeing any pool, while the Farm board shows only fields, herds and buildings.
- The engine models one pool **per service**, not one pool for all contractor work (`BASE_POOL_CREW_DAYS` per service, `contractor-capacity.ts:88-99`). The desk silently merges services in the calendar using the maximum remaining percentage (`crew-plan.ts:146-156`), which can make a fully booked service look open because another service has room.
- Quote rows show a capacity percentage that is reputation-adjusted while the pool and booked columns are the unadjusted base quote (`observe-views.ts:4827-4845` spreads `...quote` then overrides only `remainingCapacityPct` and `quotedRateCents`). A player can compute a different free share from the numbers shown side by side.
- `contractor-desk.tsx:451-453` prints crew days as "—" whenever the server omits them, with no explanation of what a crew day is or why the number is missing.
- The booking list has no row-level share: no "4 of 24 crew days", no pool left after this booking, no enterprise or field grouping beyond the raw record kind.
- There is no cancel affordance on a booking row, so the exact forfeit can only be discovered through the tool index or an alert sentence.
- The refusal path is generic: no remaining-days line, no next-week jump, and the form is not kept filled for adjustment.
- No view proves that the 25% rate is the same for every enterprise; the player has to trust it.
- Contractor crew days are not shown as external work orders in the plan or queue, so the player cannot see when the booked crew will run.
- The wizard's penalty line is an estimate from the UI's own crew cost (`contractor-booking-wizard.tsx:120-122`), not the engine's locked-cost penalty for the booking that will exist.

## Proposed UX

- **Contractor card, Farm board:** one compact card beside the map. Header "Contractor · Week 24" with a next-week arrow; one bar per quoted service (combine, spraying, tillage, drilling) split into booked and free segments, each labelled "14 free of 24 crew days". A one-line footer: "Next week with room: Week 25 · 22 free". The card links to the desk.
- **Booking form (wizard step 3):** each week row shows rate/acre, crew days free, and after selection a fixed summary block directly above Confirm: "Quote: $640 · 4 crew days · 10 remain after · Cancel penalty 25% = $160". The block is the first thing a screen reader announces on the review step.
- **Oversubscription refusal:** replace the generic banner with a card: "Only 3 crew days remain in Week 24. Nothing was booked." plus a "Book Week 25 instead" button that keeps the field and service and only changes the week. The data already comes back on the refusal (`hire-contractor.ts:516-527`).
- **Booking row:** enterprise tag (field id plus service), week, crew days, locked cost, status word, and "Penalty if cancelled now: $160 (25%)". Row actions: Cancel, Book more.
- **Cancellation dialog:** booking summary, rate basis, penalty rate and amount, "Pool after cancelling: still 10 free this week - the days do not return", and a Keep booking button. Confirm requires the same review step as any action.
- **Penalty compare:** a small "Why 25%?" disclosure showing two bookings side by side with the same rate, so equality is visible rather than asserted.
- **Empty state:** "No contractor booked. This week's pool is full and unused." with a Book action.
- **Primary flow:** notice the pool on the board -> open a service -> pick a week with the quote and remaining line visible -> confirm -> watch the bar shorten and the booking row appear -> later cancel with the exact forfeit shown before the click.
- **Hierarchy:** the board card is the summary; the desk holds quote table, bookings and calendar; the selected-record details stay one layer down. No second copy of the pool.

## Data and server needs

- `ContractorWeekQuoteView` already carries optional `poolCrewDays`, `bookedCrewDays` and `availableCrewDays` (`protocol.ts:876-883`); populate all three consistently with the published percentage or hide the percentage.
- `ContractorBookingView` already has `weekIndex`, `crewDays`, `lockedCostCents`, `ratePerAcre`, `status` and `cancellationPenaltyCents` (`protocol.ts:893-910`); add an enterprise or field label so rows can group without the raw id.
- Project the refusal's `nextAvailableWeek` and `remainingCapacityPct` into the TurnResult details the outcome banner can read, or emit a notice with the same sentence.
- Add `cancel_contractor_booking` to the Guided catalog with a booking picker and the penalty in its description; the tool already exists (`machinery.ts:1994`).
- Surface the shared capacity figure the engine already computes (`bookingsRemainingCapacityPct`, `protocol.ts:922`) on the desk header instead of only inside each service quote.
- Contractor work orders are already scheduler state; expose their contractor tag through the work-order projection so the queue can label them external.
- Keep `redactSeeds` unchanged; contractor pool fields contain no seed material (`redact.ts`).

## Accessibility

- Pool bars carry the numbers as text ("14 free of 24") plus a hatch pattern for booked and solid for free; colour is never the only difference.
- Weeks read "Week 24 · start day 162", never "W24" alone; the quote table's day column already has the day (`contractor-desk.tsx:442-444`).
- Money and crew days use units and `tabular-nums` (`Rows` already does, `contractor-desk.tsx:146-158`).
- Keyboard: the week strip is a list of buttons with `aria-pressed`; the remaining-pool summary is a labelled group announced before the Confirm button.
- Reduced motion: the bar snaps to its new length; no count-down of crew days.
- Plain copy: "oversubscribe" never appears; the refusal says "the crew is already fully booked that week".

## Player mental model and learnability

- **Prerequisites:** the player knows contractor crews are outside help hired by the job, and that a "crew day" is one crew working one day.
- **Likely misconception:** each enterprise (or each field) has its own contractor. The pool bar must visibly drop when any enterprise books, and the booking row must name the enterprise that took the days.
- **First success:** two bookings in one week from different enterprises, with the pool total still under the limit and both rows showing the same penalty rate.
- **Teaching order:** pool -> first booking -> second booking bounded -> cross-week planning -> cancellation cost.
- **Safe practice:** Practice mode starts on a half-empty week; the first cancel is a cheap booking, so the penalty is a lesson rather than a loss.

## Usability risks

- **Oversubscription by repeated booking** - prevention: the remaining-after line in the form and the live pool bar; recovery: the refusal names the remaining days and offers the next week.
- **A later week looks like it frees this week** - prevention: one bar per week with the week label always attached; recovery: inline text "crew days are per week; other weeks do not return these".
- **Penalty surprise on cancel** - prevention: every row prints its own penalty and the dialog repeats it before confirm; recovery: Keep booking.
- **Penalty seems to differ by enterprise** - prevention: the same rate is printed on every row; recovery: the compare disclosure shows two penalties side by side.
- **Trust risk: the capacity percentage disagrees with pool minus booked** - prevention: publish one consistent set of pool, booked and free numbers; recovery: a "how this is counted" note naming standing as the reason the percentage can differ from raw days.

## Emotional experience and pacing

- **Before:** the pressure of a peak week and two enterprises that both need the crew.
- **During:** the pleasure of balancing enterprises against one honest pool, with the bar responding to every choice.
- **After:** relief that the plan fit, or clear-eyed acceptance of a cancellation cost that was never a surprise.
- **Peak and ending:** the peak is a full week where every booked crew day is used and no enterprise is shorted; the ending is the season booking history with no unexplained penalty. Remove the suspicion of hidden overselling.

## Juice and feedback moments

- **Booking committed** (level 2): the pool bar shortens by the booked segment, the booking row enters with its enterprise tag, and the crew-day number settles to the exact value; reduced motion: the bar and number snap with a one-frame outline; sound: a short stamp, opt-in.
- **Pool exhausted** (level 1): the bar reaches zero, the row reads "fully booked", and the next-week button appears; reduced motion: static; sound: none.
- **Cancellation settled** (level 2): the penalty posts as one line on the receipt and the pool segment stays greyed for that week; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the player see the neighbour-driven booked share, or only their own bookings plus the free remainder?
- Is the 25% rate understandable without a worked example, or should the cancel dialog always show "25% of $640 = $160"?
- Should a full week's refusal jump straight to the next week, or require the player to choose it?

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
- Whether pools stay per service or become one cross-service pool is an engine model decision; the UI can only describe what is published.
- Contractor work orders entering the scheduler are engine state; the UI only tags them as external.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The Contractor surface is buried one level down: the player must know to open Office and pick "contractors" (`office-dialog.tsx:207`) before seeing any pool, while the Farm board shows only fields, herds and buildings.
  - The engine models one pool **per service**, not one pool for all contractor work (`BASE_POOL_CREW_DAYS` per service, `contractor-capacity.ts:88-99`). The desk silently merges services in the calendar using the maximum remaining percentage (`crew-plan.ts:146-156`), which can make a fully booked service look open because another service has room.
  - Quote rows show a capacity percentage that is reputation-adjusted while the pool and booked columns are the unadjusted base quote (`observe-views.ts:4827-4845` spreads `...quote` then overrides only `remainingCapacityPct` and `quotedRateCents`). A player can compute a different free share from the numbers shown side by side.
  - `contractor-desk.tsx:451-453` prints crew days as "—" whenever the server omits them, with no explanation of what a crew day is or why the number is missing.
  - The booking list has no row-level share: no "4 of 24 crew days", no pool left after this booking, no enterprise or field grouping beyond the raw record kind.
  - There is no cancel affordance on a booking row, so the exact forfeit can only be discovered through the tool index or an alert sentence.
  - The refusal path is generic: no remaining-days line, no next-week jump, and the form is not kept filled for adjustment.
  - No view proves that the 25% rate is the same for every enterprise; the player has to trust it.
  - Contractor crew days are not shown as external work orders in the plan or queue, so the player cannot see when the booked crew will run.
  - The wizard's penalty line is an estimate from the UI's own crew cost (`contractor-booking-wizard.tsx:120-122`), not the engine's locked-cost penalty for the booking that will exist.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
