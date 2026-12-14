# Contractor-only capacity-guard farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Contractor desk is one of the richer Guided surfaces, with a quote table, a capacity calendar, a guided booking wizard and a penalty note, and the engine already refuses overlapping windows and charges the 25% cancellation term once, but the desk never labels a stale quote, never shows the overlap before submit, never reconciles the quote against the posting, has no cancellation receipt, no before/after reputation, no contractor-only empty state on Equipment and no dead-end report.

## What the prompt asks for

- A quote shows its rate and what it covers before booking, and a stale quote is labelled stale.
- A booking for an already-committed crew is refused with the conflicting window, and the posting appears once in the ledger.
- Capacity reflects booked contractor slots, and truck-slot bounds are still respected.
- Cancelling charges the penalty exactly once and frees the slot, with a receipt showing both.
- Reputation moves capacity, and the panel shows the percentage before and after.
- A hired work order completes through the same crop path as owned-machine work, with the same quality rules.
- Any operation that no contractor can perform is reported as a finding, not routed around by buying a machine.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Quote with rate and scope before booking | partial | partial | no | Quote table `contractor-desk.tsx:387-471`; wizard rate/acre and capacity `contractor-booking-wizard.tsx:106-134`; crew-days column `contractor-desk.tsx:413-416` |
| Stale quote labelled | no | no | no | `ContractorServiceQuoteView` has `firstWeek` and `nextAction` (`protocol.ts:885-891`) but no staleness field; nothing dims or refreshes a quote |
| Overlap refused with the conflicting window | partial | partial | no | Engine `WINDOW_OVERLAP` with `conflictingBookingId` `hire-contractor.ts:449-458`; the wizard has no conflict preview; the refusal appears only as a code in the OutcomeBanner after submit (`outcome-banner.tsx:207-237`) |
| Capacity reflects booked slots | partial | partial | no | `contractorCapacityDays` maps bookings and weekly quotes `crew-plan.ts:135-175`; calendar `contractor-desk.tsx:504-513`; header chips show active bookings `:261-266` |
| Truck-slot bounds shown | no | no | no | No truck-slot figure in `ContractorDeskView` (`protocol.ts:912-924`) or the desk |
| Cancellation priced once with receipt | partial | partial | no | `cancel_contractor_booking` `registry/machinery.ts:1994`; `cancellationPenaltyCents` exists on the booking view (`protocol.ts:908`) but there is no cancel button, no receipt and no freed-slot readout in the desk |
| Reputation moves capacity, before/after | partial | partial | no | Score and band in the wizard note `contractor-booking-wizard.tsx:124-131`; reputation panel `neighbours-desk.tsx:615-628`; no percentage and no before/after |
| Hired work completes like own work | partial | partial | partial | Engine completes contractor orders `hire-contractor.ts:193-220`; work orders listed in Manual `PlayScreen.tsx:559-563`; nothing in the Guided UI traces a hired order to its crop result |
| Dead end reported as a finding | no | no | no | No operation list or dead-end report anywhere in the frontend |
| Empty equipment state | no | no | no | `equipment-desk.tsx:640-700` shows a generic "No fleet or equipment records match" only inside the Fleet search, with no "everything is hired" path |

## Gaps

- The desk is four tables and a calendar without a season frame: the player cannot see "which operation is due next and what will it cost me this week" in one line. `services` are static blurbs (`contractor-desk.tsx:39-49`, `:296-318`), not the actual due operations.
- Staleness is a real engine concept (quotes move by week, `crew-plan.ts:16-40` filters past weeks) but the UI never says a quote is old; the wizard silently uses `weeks[0]` (`contractor-booking-wizard.tsx:50`).
- The conflict is discovered late: `markerFor` can mark a week "Booked" (`contractor-desk.tsx:98-106`) yet the wizard's week list does not disable or tag booked weeks, so a student can complete a form that the engine will refuse.
- The estimate is not reconciled: the wizard warns "the engine quotes at booking and settles on completion" (`contractor-booking-wizard.tsx:114-118`) but after submit nothing compares the quoted crew cost with the ledger posting.
- Cancellation is invisible as a verb: the penalty is only a sentence in the wizard; there is no per-booking detail with "Cancel this booking (costs $X)" and no receipt afterwards.
- Reputation is shown as a band and score in one place and raw fields in another; the capacity percentage it produces is never attributed.
- Equipment has no contractor-only identity: a no-machinery farm sees empty machine chips (`equipment-desk.tsx:599-605`) rather than "You own no machines - work is hired from the Contractor desk."
- A dead end (no contractor can perform an operation) has no surface; the player would infer it from repeated refusals.

## Proposed UX

- **Contractor desk header:** three chips - "Next operation: combine harvest · field 3 · due day 18", "Booked this week: 2 · 6 crew-days", "Cash after quotes: $X" - and a single primary button, "Book the next operation".
- **Quote list as operation rows:** each due operation with its service glyph, rate/acre, crew-days, the week window, and a state chip quoted / stale / booked / no capacity. A stale row is dimmed with a "Refresh quote" button and "quoted on day 9" in text.
- **Booking preview before submit:** rate x acres = crew cost, crew-days consumed, the week window, the deposit line if any, and the 25% cancellation penalty in the same receipt; a red line appears if the window overlaps an existing booking: "This window overlaps a spraying booking on field 3. Next free slot: Midday, day 18."
- **Capacity meter:** crew-days booked / available for the week, plus one line "truck slots: 2 of 4 used" when the bound is published; the calendar keeps the booked/open markers.
- **Cancellation flow:** a booking detail panel with "Cancel (penalty $X, slot freed immediately)"; the receipt afterwards shows the penalty line once, the freed slot, and the new capacity.
- **Reputation card with attribution:** "Standing 62 (Friendly) → capacity 104% of base" and, after a change, "was 98%".
- **Hired work trace:** on a completed contractor order, a "What it did" row linking to the field's crop record and harvest lot through the same links used by the Journal (`office-links.ts`), so the player sees the same completion path as own machinery.
- **Dead-end report:** when every contractor for an operation is exhausted or none exists, a card reads "This is a finding: no contractor can {operation} in this scenario" with the days tried, the contractors asked, and a copyable summary.
- **Empty states:** Equipment - "You own no machines. Work is hired from the Contractor desk." with a button; Bookings - "No bookings yet. Quotes appear when an operation is due."
- **Primary flow:** due operation → quote row → preview with conflict check → book → calendar and capacity settle → cancel deliberately when weather turns → read the season's hire cost.

## Data and server needs

- Add `stale`, `quotedDay` and `expiresDay` to `ContractorServiceQuoteView` (`protocol.ts:885-891`), or a `quoteState` enum, so the desk can dim and refresh.
- Expose booked windows per service (`startDay`, `endDay`, `fieldId`, `bookingId`) in `ContractorDeskView` (`protocol.ts:912-924`) for pre-submit conflict checks; the engine remains the authority.
- Return the truck-slot bound alongside `npcContractorCapacityPct` so the two capacity sources are shown together.
- Return the cancellation result (`penaltyCents`, `freedSlot`, `capacityAfterPct`) as typed `details` on the tool envelope so the receipt is not parsed from raw text.
- Project an operation-due list with the enabling service and field from the scheduler, rather than regex-matching service names in the desk.
- Surface the reputation-to-capacity derivation (`contractorScore`, `contractorBand`, adjusted pct) from the engine; the UI must not compute it.
- Keep `redactSeeds` (`observation.ts:77`) applied; contractor records never need the seed.

## Accessibility

- Keyboard path through the operation rows, the week list and the cancel confirmation; focus returns to the operation row after a conflict.
- Status is icon + text + colour: quoted, stale, booked, cancelled, no capacity.
- Rates in currency with `/acre`, capacity in crew-days, windows as "day 18 · Midday".
- Reduced motion: the calendar slot fills instantly; no sliding marker (`global.css:216-219`).
- The contract terms are readable prose in the preview, not only a table row.

## Player mental model and learnability

- **Prerequisites:** work can be done by someone else for a price, and a booking reserves a time and a crew.
- **Likely misconception:** that money is the only limit. The correction: capacity is crew-days and weeks, and the meter shows it.
- **First success:** book one planting, watch the capacity meter drop, and see the crop planted through the normal completion path.
- **Teaching order:** quote → book → conflict → capacity → cancel → reputation.
- **Safe practice:** Practice mode with a small field and a forgiving calendar (Manual has the toggle at `PlayScreen.tsx:397-404`; Guided needs one), cancellations allowed with the cost previewed.

## Usability risks

- **A capacity is believed that the contractor cannot supply** - prevention: the meter and the truck-slot bound sit together; recovery: the conflict card names the limit.
- **A quote is trusted but the posting differs** - prevention: the rate is shown before and reconciled after; recovery: the ledger receipt is linked.
- **A cancellation penalty is a surprise** - prevention: it appears in the booking preview; recovery: the receipt shows it once.
- **A dead end is mistaken for bad luck** - prevention: the report says "no contractor can do this", not "try again"; recovery: it is recorded as a finding.

## Emotional experience and pacing

- **Before:** lean, scrappy confidence - no iron, but a plan.
- **During:** careful scheduling and a little tension as windows close.
- **After:** pride when the hired season completes; a fair sting when a cancellation costs money.
- **Peak and ending:** the peak is a harvest completed entirely by hired crews; the ending is the season's books showing the true cost of hiring.

## Juice and feedback moments

- **Booking confirmed** (level 2): the calendar slot fills and the capacity meter settles; reduced motion: instant fill; sound: one soft stamp, opt-in.
- **Conflict refused** (level 1): the conflicting window is outlined with a text reason; reduced motion: static outline; sound: none.
- **Cancellation posted** (level 2): the penalty line appears once and the slot clears; reduced motion: final state; sound: none.
- **Season completed on hired work** (level 3, milestone): the summary settles with operations, spend and the reputation change; reduced motion: static summary; sound: quiet completion, opt-in.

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

## Core dependencies (out of scope)

- Contractor pools, quoted rates, capacity and penalties are engine contractor authority (`hire-contractor.ts:193-220`); the UI displays them.
- Scheduler capacity and truck-slot bounds are scheduler behavior; the UI shows the result.
- Reputation and neighbour standing are engine authority (`community.ts`); the UI shows the adjusted percentage.
- Crop completion from a work order is engine crop authority; the UI never settles it itself.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The desk is four tables and a calendar without a season frame: the player cannot see "which operation is due next and what will it cost me this week" in one line. `services` are static blurbs (`contractor-desk.tsx:39-49`, `:296-318`), not the actual due operations.
  - Staleness is a real engine concept (quotes move by week, `crew-plan.ts:16-40` filters past weeks) but the UI never says a quote is old; the wizard silently uses `weeks[0]` (`contractor-booking-wizard.tsx:50`).
  - The conflict is discovered late: `markerFor` can mark a week "Booked" (`contractor-desk.tsx:98-106`) yet the wizard's week list does not disable or tag booked weeks, so a student can complete a form that the engine will refuse.
  - The estimate is not reconciled: the wizard warns "the engine quotes at booking and settles on completion" (`contractor-booking-wizard.tsx:114-118`) but after submit nothing compares the quoted crew cost with the ledger posting.
  - Cancellation is invisible as a verb: the penalty is only a sentence in the wizard; there is no per-booking detail with "Cancel this booking (costs $X)" and no receipt afterwards.
  - Reputation is shown as a band and score in one place and raw fields in another; the capacity percentage it produces is never attributed.
  - Equipment has no contractor-only identity: a no-machinery farm sees empty machine chips (`equipment-desk.tsx:599-605`) rather than "You own no machines - work is hired from the Contractor desk."
  - A dead end (no contractor can perform an operation) has no surface; the player would infer it from repeated refusals.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
