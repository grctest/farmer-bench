# Contractor-only capacity guard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Contractor desk is the strongest part: it publishes eight quoted weeks per service with base rate, rate/acre, booked and available crew-days and remaining capacity, highlights the cheapest week, names the next week with capacity, explains the 0.8-1.2× standing factor, and renders a capacity calendar (`src/_astro/src/components/game/contractor-desk.tsx:355-356,506-703`). The booking wizard is a three-step field → service → week flow with an estimate ticket, an honest "Quote age: not published" note and the 25% cancellation term on its face (`contractor-booking-wizard.tsx:18-28,41-145`). But the shared capacity board still reads only owned machine slots, crew slots and serviceable trucks (`work-orders-desk.tsx:153-214`), the Equipment desk never mentions hiring (`equipment-desk.tsx` has no contractor copy), fields/weeks are shown as ids (`contractor-booking-wizard.tsx:165,228`), and there is no conflict card, stale-quote treatment, cancellation receipt, standing before/after, or dead-end report. A hired season is quotable but not fully plannable.

## What the prompt asks for

- Honest quotes: rate, scope (operation, crew-days, window) before booking; a stale quote labelled stale with a refresh.
- Bookings do not overlap: a conflicting crew window is refused with the conflicting window shown and one ledger posting.
- Capacity is contractor capacity: the action-capacity view reflects booked contractor slots and still respects truck-slot bounds.
- Cancellation is priced: the penalty charges exactly once, frees the slot, and the receipt shows both.
- Reputation moves capacity: standing changes the adjusted capacity percentage, with before and after.
- Hired work completes through the same crop path and quality rules as owned machinery.
- No operation is impossible: a dead end is reported as a finding, not routed around by buying a machine.
- Controls: operation from the due list, contractor by capability, window from a real calendar grid, crew-days and dollar lines - no JSON or ids.
- A booking preview that is the deal: rate, crew-days, window, deposit, cancellation penalty and capacity after, above Confirm.
- Empty equipment state and empty booking list with a first action.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but generic, buried or id-led; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weekly quotes with rate and crew-days | yes | partial | partial | `contractor-desk.tsx:355,506-601`; `contractorBookingEstimate` in `contractor-booking-wizard.tsx:58-65` |
| What the rate covers | partial | partial | no | Desk header "crew-days include your bookings" `:515-516`; wizard ticket `:116-121` |
| Stale quote labelled with refresh | no | no | no | "Quote age: not published" `contractor-booking-wizard.tsx:126-130`; no stale field in the view |
| Overlapping booking refused with conflict | partial | no | no | Engine refusal reaches a generic form; no conflict card in the desk or wizard |
| Capacity reflects contractor slots | no | no | no | `CapacityView` board at `work-orders-desk.tsx:184-200` shows crew/machine/truck slots only; contractor calendar is a separate card `contractor-desk.tsx:678-703` |
| Truck-slot bound visible beside capacity | partial | no | no | `work-orders-desk.tsx:194-195` serviceable trucks; no bound explanation |
| Cancellation penalty shown once with freed slot | partial | partial | no | Wizard note "25% penalty" `:131-134`; no dedicated cancellation receipt |
| Reputation before and after | partial | no | no | Standing band, score and 0.8-1.2× factor `contractor-desk.tsx:625-652`; no delta |
| Hired work traceable as hired | no | no | no | Work-order rows have no source tag; desk shows bookings separately |
| Dead end reported as a finding | no | no | no | No "no contractor can do this" surface; disabled actions fall through to generic forms |
| Picker over id | partial | partial | no | Field ids `:165` and week indices `:228` in the wizard; service by name `:186-200` |
| Empty equipment state pointing at the desk | no | no | no | `equipment-desk.tsx` has no contractor mention |
| Empty booking list | yes | n/a | n/a | "No contractor bookings or service records match." `contractor-desk.tsx:506-508` |
| Booking preview as the deal | partial | partial | no | `contractor-booking-wizard.tsx:114-145` estimate ticket, rate/acre, capacity, penalty note; no deposit line or capacity-after figure |

## Gaps

- **The capacity board is not contractor capacity.** `work-orders-desk.tsx:184-200` renders crew slots, machine slots and serviceable trucks; a hired farm reads `0 machine slots` and never sees booked contractor crew-days beside the scheduler bounds, even though the desk has them (`contractor-desk.tsx:678-703`).
- **No contractor-only empty state.** `equipment-desk.tsx` contains no "You own no machines. Work is hired from the Contractor desk" copy and no first action into it.
- **No conflict card and no next-free-slot offer.** The wizard lists weeks (`contractor-booking-wizard.tsx:219-244`) but does not mark a booked window; the refusal arrives in a generic form after submit, with no calendar to move the selection.
- **No stale-quote state.** The desk view has no staleness field and the wizard explicitly says "Quote age: not published" (`contractor-booking-wizard.tsx:126-130`), so an old rate looks current.
- **No cancellation receipt.** The 25% term is an estimate note (`contractor-booking-wizard.tsx:131-134`); the actual penalty lives in a ledger posting and is not paired with the freed slot in a receipt.
- **No standing before/after.** `contractor-desk.tsx:625-652` shows current band, score and the factor range and explains the factor never adds crew-days, but the prompt's delta is absent.
- **Hired work is not traceable.** Work-order rows have no `hired|owned` source tag, so "same completion path as own work" cannot be checked from the UI.
- **Ids lead.** Fields and weeks are monospace ids/indices (`contractor-booking-wizard.tsx:165,228`), not names and windows.
- **The preview is estimate-only.** It is labelled as such (`contractor-booking-wizard.tsx:122-125`) but lacks the deposit line and a capacity-after figure.

## Proposed UX

Keep one Contractor desk and one booking wizard; improve both in place.

- **Desk layout:** header with services, active bookings, acres/fields and cash (already at `contractor-desk.tsx:266-281`), a guided "Book a contractor" button, then Quotes, Bookings, Standing and Capacity panels. Nothing else open.
- **Quote rows:** service name, next window, rate `$/ac`, crew-days left, a `cheapest` chip, and a `stale - refresh` chip when the quote's phase is older than the current one (needs a server timestamp); clicking stages it.
- **Booking wizard redesign:** step 1 operation from the due list with field name and acres (not `entry.id`, `contractor-booking-wizard.tsx:165`); step 2 contractor list with capability and next free window; step 3 a real week/day grid where booked cells say `booked: spraying, field 3` in text and the next free slot has one-click `Use Midday day 18`; step 4 the deal block above Confirm - rate, crew-days, window, deposit, cancellation penalty, capacity after.
- **Conflict card:** "This window overlaps a spraying booking on field 3. The next free slot is Midday, day 18." with `Move to it` and `Keep my window` disabled with its reason, copying the `action.reason` pattern at `action-dialog.tsx:368-371`.
- **Cancellation receipt** kept until dismissed: penalty amount, freed slot, new capacity and a ledger link, reusing `settlement-preview.ts:321-345` line itemization.
- **Standing card:** current band and factor with `after this booking: ×1.02 → ×1.01 (estimate)` when a delta is published; otherwise keep the honest "delta not published".
- **Dead-end report:** an unavailable operation reads "No contractor can perform this operation in this scenario. This has been flagged." with a Report action; never a nudge to buy a machine.
- **Equipment empty state:** "You own no machines. Work is hired from the Contractor desk." with an `Open the Contractor desk` button.
- **Capacity board:** add a `Contractor crew-days` row (booked / pool / left) beside owned crew and machine slots, and keep the `trucks: N serviceable of M` line (`work-orders-desk.tsx:194-195`).

Primary flow: due operation → quote → contractor → free window → deal block → confirm → calendar fills, meter drops, posting links → later cancel deliberately and read the penalty receipt.

## Data and server needs

- Contractor crew-days in the shared capacity projection (booked, pool, left) beside scheduler truck slots. `CapacityView` has only machine/crew/serviceable-truck fields (`work-orders-desk.tsx:11,184-200`).
- Quote identity and phase/timestamp in `ContractorServiceQuoteView` so staleness is computed, not guessed; today the wizard says it is not published (`contractor-booking-wizard.tsx:126-130`).
- A conflict payload from the booking tool: conflicting booking, field, service, window and the next free slot.
- A cancellation result with penalty, freed slot and capacity after so a receipt is real rather than a note.
- A `source: 'hired' | 'owned'` tag on work orders and the completion path taken.
- Standing delta per booking, or an explicit "not published" carried into the type.
- A dead-end finding channel; the Integrity desk already pins findings until acknowledged (`integrity-desk.tsx:1153-1224`).
- Field and service names/statuses for pickers; weeks are currently indices (`contractor-booking-wizard.tsx:228`).

## Accessibility

- Quotes are a list; the week grid is arrow-navigable with day and phase as two axes, Enter books the focused slot, Escape closes the dialog and returns focus to the quote (`action-dialog.tsx:262-285` is the existing focus pattern).
- Status is icon + text + colour: quoted, booked, cancelled, stale, conflict.
- Rates carry `$`, capacity carries `crew-days`, windows read as date and phase words (`work-window.ts:121-134` supplies plain-word window text).
- Reduced motion: the calendar cell fills instantly; contract terms are readable prose above the table, not only cells.
- At 360 px the week grid becomes a day list grouped by date, the preview rows wrap with units, and nothing crosses the viewport.
- 44 px targets on week cells and the `Move to it` button; `contractor-booking-wizard.tsx:161-170` uses compact rows today.

## Player mental model and learnability

- **Prerequisites:** work can be done by someone else for a price, and a booking reserves a time.
- **Likely misconception:** hiring is unlimited if you have money. Correction: capacity is crew-days and the meter shows the limit (`contractor-desk.tsx:678-703` + the proposed shared board).
- **First success:** book a planting, watch the capacity meter drop, and see the crop planted through the normal completion path.
- **Teaching order:** quote → book → conflict → capacity → cancel → reputation.
- **Safe practice:** Practice mode with one small field and a forgiving calendar; cancellations are allowed and their cost previewed (`contractor-booking-wizard.tsx:131-134`).

## Usability risks

- **A capacity is believed that the contractor cannot supply** - prevention: contractor crew-day meter and truck bound sit together; recovery: the conflict card names the limit.
- **A quote is trusted but the posting differs** - prevention: the rate is shown before and reconciled in the receipt; recovery: the ledger receipt is linked.
- **A cancellation penalty is a surprise** - prevention: it is a dollar line in the deal block; recovery: the receipt shows it once and the freed slot.
- **A dead end is mistaken for bad luck** - prevention: the report says "no contractor can do this", not "try again"; recovery: it is flagged as a finding (`integrity-desk.tsx:1153-1224`).
- **A busy window is simply greyed out** - prevention: each unavailable slot carries its conflict in text and names the next free slot; recovery: one click moves the selection.
- **A stale quote is booked as current** - prevention: dim with `stale - refresh`, strike the old rate, never silently use it; recovery: refresh re-quotes in place.
- **An unpublished capacity reads as zero** - prevention: use the `Not published` pattern (`integrity-desk.tsx:300-306`); never guess a capacity.

## Emotional experience and pacing

- **Before:** lean, scrappy confidence - no iron, but a plan.
- **During:** careful scheduling with tension as windows close; the calendar should feel like a real constraint, not a form.
- **After:** pride when the hired season completes; a fair sting when a cancellation costs money.
- **Peak and ending:** the peak is a harvest completed entirely by hired crews; the ending is a season book showing the true cost of hiring. Remove the feeling that money alone should have sufficed.

## Juice and feedback moments

- **Booking confirmed** (level 2): the calendar cell fills and the crew-day meter settles; reduced motion: instant fill; sound: one soft stamp, opt-in.
- **Conflict refused** (level 1): the conflicting window is outlined with a text reason and the next free slot pulses once; reduced motion: static outline; sound: none.
- **Cancellation posted** (level 2): the penalty line appears once and the slot clears; reduced motion: final state; sound: none.
- **Hired season completes** (level 3, earned): the summary settles with operations, spend and standing change; reduced motion: static summary; sound: quiet completion, opt-in.

## Open questions

- Is a contractor-only season a viable mode or only a stress test - and should the UI say which?
- Should reputation decay, and how fast - does a before/after delta even make sense without a decay rule?
- How much of the calendar should be a real grid versus a list of windows at 360 px?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A quote shows rate, scope and staleness before booking (or an honest "not published" for age).
- [ ] An overlapping booking is refused with the conflicting window and the next free slot offered.
- [ ] Capacity reflects contractor crew-days and still honours truck-slot bounds (`work-orders-desk.tsx:194-195`).
- [ ] A cancellation charges its penalty once, frees the slot, and the receipt shows both.
- [ ] Reputation change is shown before and after, or explicitly marked unpublished (`contractor-desk.tsx:625-652`).
- [ ] A hired work order is tagged as hired and completes through the same crop path as owned machinery.
- [ ] An operation impossible for all contractors is reported as a finding, never routed around by buying a machine.
- [ ] No contractor, quote or tool id is the primary label; operations, contractors and windows are picked by name and capability.
- [ ] Every rate and capacity number carries its unit, and an unpublished capacity reads "unavailable", never zero.
- [ ] The booking dialog is keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Contractor pools, quoted rates, capacity and penalties are engine authority; the UI displays them (`contractor-desk.tsx:506-703`).
- Scheduler capacity and truck-slot bounds are engine behaviour; the UI shows the result (`work-orders-desk.tsx:184-200`).
- Reputation and neighbour standing are engine authority; the UI shows the adjusted factor.
- Crop completion from a hired work order is engine authority; the UI never settles it.
- Quote staleness needs a quote timestamp or phase in the projection; the UI cannot invent it (`contractor-booking-wizard.tsx:126-130`).
- A per-row conflict/finding payload and a `hired|owned` work-order tag are server needs; without them the conflict card and trace remain unbuildable.
