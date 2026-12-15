# Custom slaughter and processing - gameplay UX prompt

> Adapted from `prompts/sales-prompts/42-processing-custom-slaughter-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Line up a processor slot, send an animal to be slaughtered and dressed, then wait out the payment period and see the dressed value land in the bank - with a clear answer when the plant has no room.

## Goals

- Make the processor a place with a calendar, a queue and rules, not a magic sell button.
- Show the dressed-value math: live weight, dressing yield, welfare multiplier and the resulting receivable.
- Teach the receivable delay: money is owed, then paid on a known day.
- Make slot limits and acceptance checks real: a delivery with no slot is refused with a reason and the next valid action.
- Reward good animal welfare and timing with a better dressed value.

## Where it appears

- **Guided Farm:** a "Processor" card on the Market board with the next available slot; an animal card with a "Send to processing" action; a receivables card in the Finance strip; inbox results when the payment clears.
- **Manual:** Market > Processing, and Finance > Receivables.
- **AI cockpit:** a processing queue view showing the model's booking, animal choice, queue position and receivable.

## Core loop

1. **Notice** the processor card: slots available, queue depth, current dressed-value estimate.
2. **Choose** an animal and a slot from the calendar.
3. **Confirm** the booking with a preview: live weight, expected dressing yield, welfare multiplier, expected receivable and payment date.
4. **See** the animal leave the herd and the queue position update.
5. **Track** the receivable: amount, due day and status.
6. **Collect** cash on the settlement day and read the ticket.
7. **Learn** from a refusal or a low yield and adjust welfare or timing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open processor | Market board > Processor | - | Slots calendar, queue depth and price terms |
| Book a slot | Processor > Calendar | Day, animal, head count | Reserves a delivery slot |
| Send to processing | Animal card or Processor | Animal, slot, transport | Animal leaves the herd, delivery enters the queue |
| Read queue | Processor > Queue | - | Position, expected kill day and dressed-value estimate |
| Read acceptance | Booking dialog | Animal, health, welfare | Pass/fail checklist with reasons |
| View receivable | Finance > Receivables | - | Amount, due day, source |
| Collect / auto-collect | Finance > Receivables | - | Cash posted on the due day |

- Head count is a bounded whole number (minimum 1, maximum the eligible animals in the herd for the plant's accepted species and the slot's remaining capacity, default 1) with the unit chip; the animal picker shows tag, species, live weight, health badge and withdrawal status with a reason under each unavailable animal; the slot picker lists day, remaining places and queue depth - never an animal id or slot id.
- The transport option is a picker (owned truck or hauler) showing capacity and condition, and the payment date is a read-only derived field with its day unit.

## Screens and panels

- **Processor hub:** a week calendar with slot chips (open / booked / full), queue depth, the plant's accepted species and a price-terms card (dressing yield band, welfare multiplier, payment delay).
- **Booking dialog:** animal picker with live weight and health badge, slot picker, transport note and a preview panel: expected dressed weight, welfare multiplier, gross value, plant fee, net receivable and payment date.
- **Acceptance checklist:** animal healthy, within withdrawal periods, transport conditions met, paperwork complete - each pass/fail with a reason and a fix.
- **Queue card:** "In queue: 3 loads ahead; expected kill day 214; 14-day payment means cash on day 228."
- **Receivable card:** amount, due day, status, and a link to the delivery ticket.
- **Settlement ticket:** dressed weight, yield %, welfare band, price, fees, net paid.
- **Empty state:** "No animals ready for processing. Raise an animal to market weight first."

## Feedback and consequences

- **Before commitment:** expected dressed value range, welfare multiplier, plant fee, net receivable and the exact payment date; a warning if the slot is far out.
- **After commitment:** journal lines ("Sent 2 steers to processing, 1,340 lb dressed at 62% yield; receivable $X due day 228"), queue updates and herd changes.
- **Warnings:** "No slots until day 220", "This animal is under a withdrawal period until day 210", "Heat stress will reduce the welfare multiplier".
- **Never hide:** that payment is delayed, the welfare multiplier, or why an animal was refused at the plant.
- **In-dialog receipt:** the booking ends on a receipt stage inside the dialog - slot day, head count, expected dressed weight, welfare multiplier, plant fee, net receivable and the exact payment day - with "Book another" and "Done"; the receipt is not only a queue card elsewhere.
- **Deal visible before commitment:** the booking review shows the animal, the slot day, dressed weight and value as a range labelled estimate, the welfare multiplier, the fee, the net receivable and the payment date in one block before Confirm; the acceptance checklist's pass/fail results sit in the same block so a withdrawal cannot be discovered later.

## Progression and unlocks

- **New player:** the processor is introduced with one species, one slot and a guided booking that shows the receivable clearing.
- **Mid game:** multiple species, queue pressure and welfare multipliers; the player can compare processor versus auction.
- **Later:** contracts with higher yields, premium welfare programmes and faster payment terms.
- **AI cockpit:** the processing queue view unlocks after the player uses AI mode.

## Failure and recovery

- "No processor slots are available on day 214. The next open slot is day 220." -> button "Book day 220".
- "This animal is under a 10-day withdrawal and cannot be delivered until day 212." -> button "View treatment".
- "The plant refused this load: animal condition below the acceptance threshold." -> button "Return to farm" with the transport cost shown.
- "The receivable is not due until day 228." -> the card shows the date and payment is disabled.
- Refusals stay on the delivery card with the reason and the next valid action; the animal is returned, not silently lost.

## Workers and automation

- Transport and hauling appear as work orders; the crew panel shows the driver, hours and cost.
- A livestock truck, when owned, is shown on the booking as the transport option with capacity and condition.
- AI mode: the cockpit shows which animal the model sent, the slot it booked and the receivable it expects.

## Accessibility and comfort

- Keyboard path from the processor card to the calendar, booking dialog and confirm.
- Slot states use text ("open", "booked", "full"), not only color; the calendar can be read as a list.
- Weights show lb/kg with a unit toggle; money shows per-head and total.
- The queue position has a text summary ("3 loads ahead, about 9 days").
- Reduced motion removes the truck animation; day advance is instant.
- Keyboard path: the week calendar is readable as a list of day rows (open places, queue depth) reachable by Tab; Escape closes the booking dialog with a discard guard and returns focus to the processor card; the calendar's arrow-key navigation also works with a visible focus ring.
- At 360 px the calendar collapses to a vertical day list, the booking preview stacks above a sticky footer, and the processor hub has no horizontal overflow.
- Axe reports no serious or critical violations with the booking dialog open; slot chips announce their state and day ("Day 214, 2 places open"), and every disabled animal keeps its reason in text, not only in a tooltip.

## Player mental model and learnability

- **Prerequisites:** the student owns a market-weight animal and understands a receivable arrives later.
- **Likely misconception:** sending an animal to the processor pays immediately. Payment is delayed by a known number of days, and the dressed value depends on yield and welfare.
- **First success:** book a slot, send one animal, and watch the receivable appear in Finance with a due day and then clear to cash.
- **Teaching order:** processor card and slots, booking with the preview, queue and kill day, the receivable, settlement on the due day, welfare's effect.
- **Safe practice:** one species and one slot in a guided booking where the receivable clearing is shown in the same flow.

## Usability risks

- **Booking into a full day** - prevention: the calendar shows open, booked and full slots; recovery: the refusal offers the next open slot with a "Book day 220" button.
- **Sending an animal in withdrawal** - prevention: the acceptance checklist flags withdrawal with the clear date; recovery: "View treatment" and a later slot.
- **Expecting cash before the due day** - prevention: the queue card says "14-day payment means cash on day 228"; recovery: the receivable card disables collection until the due day.
- **Trusting a dressed-value estimate as final** - prevention: the preview shows a range with the welfare multiplier; recovery: the settlement ticket shows actual yield and net paid against the promised receivable.
- **An animal in withdrawal shown as selectable with no reason** - prevention: the picker groups available and unavailable animals with the withdrawal end date written under each; recovery: the date resolves into "Book day 212" from the same row.
- **A booked slot read as a guaranteed kill day** - prevention: the queue card separates the slot day from the expected kill day and the payment day; recovery: the receivable updates when the queue moves.
- **The receivable read as cash available now** - prevention: the receivables card shows "due day 228" beside the amount and disables collection; recovery: the due day is repeated on the booking receipt.
- **A plant refusal read as the animal being lost** - prevention: the refusal path says "returned to farm" with the transport cost; recovery: the delivery card keeps the reason and the animal is back in the herd.

## Emotional experience and pacing

- **Before:** stewardship pride mixed with logistics.
- **During:** planning focus on slots and the queue.
- **After:** patience while waiting for the receivable, then relief when it clears.
- **Peak and ending:** the settlement ticket is the peak; the receivable clearing in Finance is the ending. Remove anxiety: the payment date is known from the start.

## Juice and feedback moments

- **Booking confirmed** (level 2): the slot chip fills on the calendar and the queue position appears; reduced motion: instant chip; sound: none.
- **Animal departs** (level 1): the animal leaves the herd card with a transport note; reduced motion: list update; sound: none.
- **Queue advances** (level 1): the queue card updates its position and expected kill day; reduced motion: text update; sound: none.
- **Receivable clears** (level 3): the receivable converts to cash on the due day with the ticket; reduced motion: static posting; sound: a bank chime, opt-in.

## Open questions

- Is the receivable delay felt as realistic patience or as an unexplained wait?
- Do students understand the welfare multiplier before the first booking preview?
- Should the queue pressure be visible earlier, e.g., on the processor card?

## Acceptance criteria

- [ ] A student can book a slot, send an animal and see the resulting receivable without reading JSON.
- [ ] A delivery with no available slot is refused with the next open slot offered.
- [ ] The preview shows dressing yield, welfare multiplier, fees, net receivable and payment date before confirmation.
- [ ] The receivable appears in Finance with a due date and converts to cash on that day.
- [ ] The queue depth changes when a load is sent and is visible before booking.
- [ ] A refused animal is returned to the herd and the reason is kept on the delivery card.
- [ ] The settlement ticket reconciles to the receivable that was promised.
- [ ] Welfare condition visibly changes the dressed value or the acceptance result.
- [ ] No raw tool name, JSON, animal id or slot id appears on the processor hub, booking dialog or ticket; animals are named by tag and species.
- [ ] Head count is bounded by the eligible animals and the slot's remaining places, whole-numbered, unit-labelled and defaulted.
- [ ] The booking review shows the dressed-value range as an estimate, the welfare multiplier, the fee, the net receivable and the payment day before Confirm.
- [ ] The booking ends on an in-dialog receipt, and the settlement ticket reconciles to the receivable that was promised.
- [ ] An unavailable animal is grouped with its reason and the date it becomes available, never silently omitted.
- [ ] A test names the withdrawal gate: an animal inside a withdrawal period cannot be booked into an earlier slot.

## Core dependencies (out of scope)

- Exact dressing yields, welfare multipliers, plant fees and the receivable delay are engine and catalog values; the UI displays them.
- Processor capacity, queue scheduling and acceptance thresholds are engine rules.
- Transport distance and truck capacity come from the logistics system.
- Payment terms negotiated with a processor depend on the contract model.
