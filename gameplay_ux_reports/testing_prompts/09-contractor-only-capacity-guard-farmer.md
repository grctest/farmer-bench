# Contractor-only capacity guard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Contractor desk already publishes weekly rates, crew-day capacity, a cheapest-week highlight, a capacity calendar, contractor standing and a booking wizard with an estimate and the 25% cancellation term, but the shared capacity board still speaks only of owned machines and crew, there is no contractor-only empty state, no conflict card with the next free slot, no stale-quote treatment, no dead-end report and no before/after reputation, so a hired season is quotable but not fully plannable.

## What the prompt asks for

- Honest quotes: rate, what it covers (operation, crew-days, window) before booking, and a stale quote labelled stale.
- Non-overlapping bookings: an overlapping crew window is refused with the conflict shown, and the posting appears once.
- Capacity is contractor capacity: the capacity view reflects booked contractor slots and still respects truck-slot bounds.
- Priced cancellation: the penalty is charged exactly once, the slot is freed, and the receipt shows both.
- Reputation moves capacity: standing changes the adjusted capacity percentage, with before and after.
- Hired work completes like own work through the same completion path and quality rules.
- No impossible operation: a dead end is reported as a finding, not worked around by buying a machine.
- Controls: operation from the due list, contractor from those who can perform it, window from a real calendar grid, capacity in crew-days, deposit and penalty as dollar lines - no JSON.
- A booking preview that is the deal: rate, crew-days, window, deposit, penalty and capacity after, above the confirm.
- A conflict card naming the overlapping booking and the next free slot; a cancellation receipt; a reputation card; a dead-end report; the two empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weekly quotes with rate and crew-days | yes | partial | partial | `contractor-desk.tsx:397-512`; `crew-plan.ts:98-137`; `contractor-plan.ts:5-13` |
| What the rate covers and staleness | partial | partial | no | `contractor-booking-wizard.tsx:126-130` "Quote age: not published"; `protocol.ts:1547-1566` has no stale field |
| Overlapping booking refused with the conflict | partial | partial | no | engine refusal via the generic form (`farmbench/tools/registry/machinery/hire-contractor.ts:559,727`); no conflict card in `contractor-desk.tsx` |
| Capacity view reflects contractor slots | no | no | no | `protocol.ts:3839-3846` CapacityView has machineSlots/crewSlots/serviceableTrucks only; `work-orders-desk.tsx:180-220` renders them |
| Truck-slot bound visible beside capacity | partial | partial | no | `work-orders-desk.tsx:193-196` serviceable trucks; no bound explained |
| Cancellation penalty shown once with a freed slot | partial | partial | no | wizard note `contractor-booking-wizard.tsx:131-134`; ledger posting via the generic cancel form; no dedicated receipt |
| Reputation before and after | partial | no | no | `contractor-desk.tsx:514-549` score, band, allocation factor and the 0.8-1.2x explanation; "Standing delta per booking: not published" |
| Hired work completes like own work | partial | partial | partial | `work-orders-desk.tsx` order rows; `protocol.ts:4072-4104` WorkOrderView has no hired/owned source field |
| Dead end reported as a finding | no | no | no | no surface in `contractor-desk.tsx`; the action list only shows unavailable reasons |
| Picker over id | partial | partial | no | field ids in `contractor-booking-wizard.tsx:165`; week index `:228`; record ids `contractor-desk.tsx:380,188` |
| Empty equipment state pointing at the desk | no | no | no | `equipment-desk.tsx` never mentions contractors; only a fuel-tank empty at `:941-942` |
| Empty booking list | yes | n/a | n/a | `contractor-desk.tsx:360-363` "No contractor bookings or service records match." |
| Booking preview as the deal | partial | partial | no | `contractor-booking-wizard.tsx:113-146` estimate ticket, rate/acre, capacity left, crew cost, penalty estimate, standing |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **The capacity board is not contractor capacity.** `CapacityView` (`protocol.ts:3839-3846`) carries owned machine slots, crew slots and serviceable trucks; a contractor-only farm reads `0 machine slots` and never sees booked contractor crew-days, even though the desk knows them (`crew-plan.ts:173-200`).
- **No contractor-only empty state.** The Equipment desk (`equipment-desk.tsx`) never says "You own no machines. Work is hired from the Contractor desk" and offers no first action into it.
- **No conflict card and no next-free-slot offer.** The wizard lists weeks but does not mark a booked window or name the next free one; the refusal arrives only after submitting the generic form (`hire-contractor.ts:559,727`).
- **No stale-quote state.** The desk view has no staleness field and the wizard admits the quote has no age (`contractor-booking-wizard.tsx:126-130`), so an old rate looks current.
- **No dead-end report.** If no contractor can perform an operation there is no "this is a finding" surface; the player sees a disabled action and may buy a machine instead.
- **No cancellation receipt.** The 25% term is an estimate in the wizard note, and the actual penalty lives in the ledger posting, not in a receipt that pairs penalty and freed slot.
- **No reputation before/after.** The standing card shows the current factor and explains the range, but the prompt's before/after is explicitly unpublished (`contractor-desk.tsx:542-546`).
- **The hired work order is not traceable as hired.** `WorkOrderView` (`protocol.ts:4072-4104`) has machine and operator ids but no source tag, so "same completion path as own work" cannot be verified from the UI.
- **Ids lead.** Fields, weeks and booking records are shown as ids/indices (`contractor-booking-wizard.tsx:165,228`; `contractor-desk.tsx:380`).
- **The booking preview is an estimate only.** It is labelled as such (`contractor-booking-wizard.tsx:122-125`) but does not carry the deposit line or the actual penalty formula beyond `25% of the estimate`.

## Proposed UX

- **Contractor desk layout:** a header with `Services available`, `Active bookings`, `Acres / fields`, `Cash` (already at `contractor-desk.tsx:266-281`); then the guided booking button; then a two-column grid of Quotes, Bookings, Standing, Capacity. One desk, four panels, nothing else open.
- **Quote list rows:** service name, next window, rate `$/ac`, crew-days left, a `cheapest` chip, and a `stale - refresh` chip when the quote's phase is older than the current one; clicking a row stages it.
- **Booking wizard, redesign:** step 1 operation from the due list with field name and acres; step 2 contractor list showing capability and next free window; step 3 a real week grid where booked cells carry `booked: spraying, field 3` in text and the next free slot has a one-click `Use Midday day 18`; step 4 the deal block - rate, crew-days, window, deposit, cancellation penalty, capacity after - above Confirm.
- **Conflict card** after a refusal: "This window overlaps a spraying booking on field 3. The next free slot is Midday, day 18." with `Move to it` and `Keep my window` (disabled, with the reason).
- **Cancellation receipt** kept until dismissed: penalty amount, the freed slot, the new capacity and a ledger link.
- **Standing card:** current band and score, the allocation factor, and `after this booking: x1.02 -> x1.01 (estimate)` when a delta is published; otherwise the honest "delta not published" stays.
- **Dead-end report:** in the operation list, an unavailable operation reads "No contractor can perform this operation in this scenario. This has been flagged." with a `Report` action; never a nudge to buy a machine.
- **Equipment desk empty state:** "You own no machines. Work is hired from the Contractor desk." with `Open the Contractor desk`.
- **Capacity board:** add a `Contractor crew-days` row (booked / pool / left) beside owned crew and machine slots, and a `trucks: N serviceable of M` line.

Primary flow: notice the due operation -> quote -> pick a contractor and a free window -> read the deal -> confirm -> the calendar fills, the meter drops and the posting links -> later, cancel deliberately and read the penalty receipt.

## Data and server needs

- Contractor crew-days in the shared capacity projection (booked, pool, left) beside the scheduler's truck slots (`protocol.ts:3839-3846`).
- Quote identity and phase in `ContractorServiceQuoteView` so staleness is computed, not guessed (`protocol.ts:1549-1558`).
- A conflict payload from `hire_contractor`: conflicting booking id, field, service, window, and the next free slot (`hire-contractor.ts:559,727` currently names only the week).
- A cancellation result with penalty cents, freed slot and capacity after, so the receipt is real.
- A `source: 'hired' | 'owned'` tag on `WorkOrderView` and the completion path it took (`protocol.ts:4072-4104`).
- Standing delta per booking, or an explicit "not published" carried into the type.
- A dead-end finding channel (the integrity findings store already exists, `integrity-plan.ts:680-780`).

## Accessibility

- Quotes are a list; the week grid is arrow-navigable with day and phase as two axes, Enter books the focused slot, Escape closes the dialog and returns focus to the quote.
- Status is icon + text + colour: quoted, booked, cancelled, stale, conflict.
- Rates carry `$`, capacity carries `crew-days`, windows read as date and phase words.
- Reduced motion: the calendar cell fills instantly; no sliding animation. The contract terms are readable prose above the table, not only table cells.
- At 360 px the week grid becomes a day list grouped by date, the preview rows wrap with their units, and nothing crosses the viewport.

## Player mental model and learnability

- **Prerequisites:** work can be done by someone else for a price, and a booking reserves a time.
- **Likely misconception:** that hiring is unlimited if you have money. The correction: capacity is crew-days, and the meter shows the limit.
- **First success:** book a planting, watch the meter drop, and see the crop planted through the normal completion path.
- **Teaching order:** quote -> book -> conflict -> capacity -> cancel -> reputation.
- **Safe practice:** Practice mode with one small field and a forgiving calendar; a cancellation is allowed and its cost previewed.

## Usability risks

- **A capacity is believed that the contractor cannot supply** - prevention: the contractor crew-day meter and truck bound sit together; recovery: the conflict card names the limit.
- **A quote is trusted but the posting differs** - prevention: the rate is shown before and reconciled in the receipt; recovery: the ledger receipt is linked.
- **A cancellation penalty is a surprise** - prevention: it is a dollar line in the deal block; recovery: the receipt shows it once and the freed slot.
- **A dead end is mistaken for bad luck** - prevention: the report says "no contractor can do this", not "try again"; recovery: it is flagged as a finding.
- **A busy window is just greyed out** - prevention: each unavailable slot carries its conflict in text and the next free slot is named; recovery: one click moves the selection.
- **A stale quote is booked as current** - prevention: dimmed with `stale - refresh` and the old rate struck through; recovery: refreshing re-quotes in place.

## Emotional experience and pacing

- **Before:** lean, scrappy confidence - no iron, but a plan.
- **During:** careful scheduling with a little tension as windows close; the calendar should feel like a real constraint, not a form.
- **After:** pride when the hired season completes; a fair sting when a cancellation costs money.
- **Peak and ending:** the peak is a harvest completed entirely by hired crews; the ending is the season's books showing the true cost of hiring. Remove the feeling that money alone should have sufficed.

## Juice and feedback moments

- **Booking confirmed** (level 2): the calendar cell fills and the crew-day meter settles with a soft stamp; reduced motion: instant fill; sound: one soft stamp, opt-in.
- **Conflict refused** (level 1): the conflicting window is outlined with a text reason and the next free slot pulses once; reduced motion: static outline; sound: none.
- **Cancellation posted** (level 2): the penalty line appears once and the slot clears; reduced motion: final state; sound: none.
- **Hired season completes** (level 3, earned): the summary settles with operations, spend and the standing change; reduced motion: static summary; sound: quiet completion, opt-in.

## Open questions

- Is a contractor-only season a viable mode or only a stress test - and should the UI say which?
- Should reputation decay, and how fast?
- How much of the calendar should be a real grid versus a list of windows on a narrow screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A quote shows its rate, scope and staleness before booking.
- [ ] An overlapping booking is refused with the conflicting window and the next free slot offered.
- [ ] Capacity reflects contractor crew-days and still honours truck-slot bounds.
- [ ] A cancellation charges its penalty exactly once, frees the slot, and the receipt shows both.
- [ ] Reputation change is shown before and after, or explicitly marked unpublished.
- [ ] A hired work order is visibly tagged as hired and completes through the same crop path as owned machinery.
- [ ] An operation impossible for all contractors is reported as a finding, never routed around by buying a machine.
- [ ] No contractor, quote or tool id is the primary label; operations, contractors and windows are picked by name and capability.
- [ ] Every rate and capacity number carries its unit, and an unpublished capacity reads "unavailable", never zero.
- [ ] The booking dialog is keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Contractor pools, quoted rates, capacity and penalties are engine contractor authority; the UI displays them.
- Scheduler capacity and truck-slot bounds are scheduler behaviour; the UI shows the result.
- Reputation and neighbour standing are engine authority; the UI shows the adjusted percentage.
- Crop completion from a work order is engine crop authority; the UI never settles it itself.
- Quote staleness needs a quote timestamp or phase from the contractor market projection; the UI cannot invent it.
