# Custom slaughter and processing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/42-processing-custom-slaughter-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a player flow; partially supported at the data layer. There is a real `send_to_processing` action (`action-catalog.ts:1192-1196`), a typed receivable with amount and due day (`protocol.ts:1391-1398`) shown in the contract book and Finance (`contract-book.tsx:30`, `finance-desk.tsx:1702-1720`), and withdrawal/treatment messaging (`action-catalog.ts:415`, `:579`). There is no processor hub, slot calendar, queue, dressed-value preview with yield and welfare multiplier, acceptance checklist or refusal-to-herd path. The player can send an animal, but cannot see what the plant will pay, when cash clears, or why a load was refused.

## What the prompt asks for

- Make the processor a place with a calendar, a queue and rules, not a magic sell button.
- Show dressed-value math: live weight, dressing yield, welfare multiplier and receivable.
- Teach the receivable delay: money is owed, then paid on a known day.
- Make slot limits and acceptance checks real, with a reason and next valid action.
- Reward welfare and timing with better dressed value.
- Provide a processor hub, booking dialog, acceptance checklist, queue card, receivable card and ticket.
- Preview dressed-value range, welfare multiplier, fee, net receivable and exact payment date before confirmation.
- Keep refusals on the delivery card and return the animal to the herd.
- Give AI mode a queue view with booking, animal choice, queue position and receivable.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Send-to-processing action exists | partial | partial | no | `action-catalog.ts:1192-1196` (`send_to_processing`) |
| Processor hub with slot calendar | no | no | no | No processor component; `market-desk.tsx` shows lots/contracts only |
| Queue depth and expected kill day | no | no | no | No queue view |
| Dressed-value preview (weight, yield, welfare, fee, net) | no | no | no | No dressed-value fields; generic preview `action-dialog.tsx:506-555` |
| Acceptance checklist with pass/fail and reasons | no | no | no | Withdrawal treatment actions exist `action-catalog.ts:415`, `:579`; no gate list |
| Withdrawal hold on an animal | partial | partial | no | `protocol.ts` herd withdrawal fields via `view-model.ts:270-296`; `processing-desk.tsx:131` hint |
| Receivable with amount and due day | yes | yes | no | `protocol.ts:1391-1398`; `contract-book.tsx:30`; `finance-desk.tsx:1702-1720` |
| Receivable converts to cash on the due day | partial | partial | no | Due-day rows `finance-desk.tsx:1715-1720`; no collect button state shown here |
| Settlement ticket with dressed weight and yield | no | no | no | Generic receipt `action-dialog.tsx:969-1129`; no dressed fields |
| Slot refusal with next open slot | no | no | no | No slot state published |
| Refused animal returned with reason | no | no | no | No refusal object; animal state not tied to a delivery card |
| AI processing queue view | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332`; no queue payload |

## Gaps

- There is no processor place. `send_to_processing` is a generic action (`action-catalog.ts:1192-1196`) with no slot calendar, capacity or queue depth, so the prompt's central "plant with rules" metaphor is missing.
- No dressed-value math is published. There is no live weight, dressing yield, welfare multiplier or plant fee in the read models; the shared preview (`action-dialog.tsx:506-555`) cannot show a net receivable or exact payment date.
- The acceptance checklist and refusal path do not exist. Withdrawal treatments are recorded (`action-catalog.ts:415`, `:579`) and herd withdrawal flags are projected (`view-model.ts:270-296`), but there is no pass/fail gate that binds an animal to a slot.
- Receivables are generic contract rows (`protocol.ts:1391-1398`, `contract-book.tsx:30`, `finance-desk.tsx:1715-1720`); they do not name a plant, dressed weight or a payment-day promise to reconcile against.
- A booking receipt cannot exist: the generic receipt (`action-dialog.tsx:969-1129`) has no slot day, head count or payment day.
- The AI trace prints the raw tool (`decision-trace-panel.tsx:332`) with no queue position or receivable payload.

## Proposed UX

- **Processor hub** on the Market board: a week calendar with `open / booked / full` slot chips, queue depth, accepted species and a price-terms card (dressing-yield band, welfare multiplier, payment delay). The calendar has a list view for keyboard and screen-reader users.
- **Booking dialog** reusing the shared preview + receipt: animal picker grouped into available and unavailable with live weight, health badge and withdrawal end date under each; slot picker with remaining places and queue depth; transport picker (owned truck or hauler). The preview shows expected dressed weight and value as a **range labelled estimate**, welfare multiplier, plant fee, net receivable and exact payment date, with the acceptance checklist pass/fail rows in the same block.
- **Acceptance checklist**: healthy, within withdrawal, transport conditions met, paperwork complete — each with a reason and fix; an animal inside a withdrawal period is disabled with `Book day 212` on the row.
- **Queue card**: `In queue: 3 loads ahead; expected kill day 214; 14-day payment means cash on day 228`, separating slot day, kill day and payment day.
- **Receivable card** in Finance: amount, due day `228`, status and a link to the delivery ticket; collection is disabled until the due day with the reason on the button.
- **Settlement ticket**: dressed weight, yield %, welfare band, price, fees and net paid, reconciled to the promised receivable; a plant refusal says `returned to farm` with transport cost and keeps the reason on the delivery card.
- **Empty states**: `No animals ready for processing. Raise an animal to market weight first.` and `No processor slots available on day 214 - next open slot day 220.`
- **Manual**: keep `send_to_processing`, transport and Finance -> Receivables forms; render the same preview and ticket from published data with no ids.
- **AI cockpit**: a queue view — animal, slot, queue position and receivable — with each figure linked to the settled result.

## Data and server needs

- Publish a processor view: slots (day, remaining places, state, accepted species), queue depth and expected kill day, price terms (yield band, welfare multiplier, fee, payment delay).
- Publish a booking quote with dressed-weight range, welfare multiplier, fee, net receivable and exact payment day, plus an acceptance checklist with reasons and enabling tools.
- Publish a delivery object with `booked / in queue / refused / settled`, a refusal reason and a return-to-herd guarantee; publish a settlement ticket with dressed weight, yield and net paid.
- Tie receivables to a plant and a due-day payment promise (`protocol.ts:1391-1398` currently has only buyer and amount), with a collect action gated by the due day.
- Redaction: plant pricing and welfare bands are farm-private contract terms; keep them out of shared leaderboards and compare views.

## Accessibility

- Keyboard path from processor card to calendar, booking dialog and confirm; the week calendar is readable as day rows and supports arrow keys with a visible focus ring.
- Slot states use text (`open`, `booked`, `full`), not colour; weights carry lb/kg with a unit toggle; money shows per-head and total.
- Queue position has a text summary (`3 loads ahead, about 9 days`).
- Reduced motion removes truck animation; day advance is instant.
- Escape closes the booking dialog with a discard guard and returns focus to the processor card.
- At 360 px the calendar collapses to a vertical day list, the preview stacks above a sticky footer, and the hub has no horizontal overflow.
- Axe reports no serious/critical violations with the dialog open; slot chips announce state and day (`Day 214, 2 places open`), and every disabled animal keeps its reason in text, not only a tooltip.

## Player mental model and learnability

- **Prerequisites:** the student owns a market-weight animal and understands that a receivable arrives later.
- **Likely misconception:** sending an animal pays immediately. Payment is delayed by a known number of days and dressed value depends on yield and welfare.
- **First success:** book a slot, send one animal, watch the receivable appear with a due day, then clear to cash.
- **Teaching order:** processor card and slots, booking with preview, queue and kill day, the receivable, settlement on the due day, welfare's effect.
- **Safe practice:** one species and one slot in a guided booking where the receivable clearing is shown in the same flow.

## Usability risks

- **Booking into a full day** - prevention: calendar shows open/booked/full; recovery: refusal offers `Book day 220`.
- **Sending an animal in withdrawal** - prevention: checklist flags withdrawal with the date; recovery: `View treatment` and a later slot.
- **Expecting cash before the due day** - prevention: queue card says `14-day payment means cash on day 228`; recovery: receivable disables collection until due.
- **Trusting a dressed-value estimate as final** - prevention: preview shows a range with welfare multiplier; recovery: ticket shows actual yield and net against the promised receivable.
- **An animal in withdrawal shown selectable with no reason** - prevention: picker groups unavailable animals with the end date; recovery: row resolves to `Book day 212`.
- **A booked slot read as a guaranteed kill day** - prevention: queue card separates slot, kill and payment days; recovery: receivable updates when the queue moves.
- **A plant refusal read as the animal being lost** - prevention: refusal says `returned to farm` with transport cost; recovery: delivery card keeps reason and animal is back in the herd.

## Emotional experience and pacing

- **Before:** stewardship pride mixed with logistics.
- **During:** planning focus on slots and the queue.
- **After:** patience while waiting, then relief when the receivable clears.
- **Peak and ending:** the settlement ticket is the peak; receivable clearing in Finance is the ending. Remove anxiety - the payment date is known from the start.

## Juice and feedback moments

- **Booking confirmed** (level 2): slot chip fills and queue position appears; reduced motion: instant chip; sound: none.
- **Animal departs** (level 1): animal leaves the herd card with a transport note; reduced motion: list update; sound: none.
- **Queue advances** (level 1): queue card updates position and kill day; reduced motion: text update; sound: none.
- **Receivable clears** (level 3): converts to cash on the due day with the ticket; reduced motion: static posting; sound: bank chime, opt-in.

## Open questions

- Is the receivable delay felt as realistic patience or an unexplained wait?
- Do students understand the welfare multiplier before the first booking preview?
- Should queue pressure be visible earlier, e.g. on the processor card?

## Acceptance criteria

- [ ] A student can book a slot, send an animal and see the resulting receivable without JSON or a tool name.
- [ ] A delivery with no available slot is refused with the next open slot offered.
- [ ] The preview shows yield, welfare multiplier, fees, net receivable and payment date before confirmation.
- [ ] The receivable appears in Finance with a due date and converts to cash on that day.
- [ ] Queue depth changes when a load is sent and is visible before booking.
- [ ] A refused animal is returned to the herd and the reason is kept on the delivery card.
- [ ] The settlement ticket reconciles to the promised receivable.
- [ ] Welfare condition visibly changes dressed value or acceptance.
- [ ] No raw tool name, JSON, animal id or slot id appears; animals are named by tag and species.
- [ ] Head count is bounded by eligible animals and slot places, whole-numbered, unit-labelled and defaulted.
- [ ] The booking review shows dressed value as an estimate, welfare, fee, net receivable and payment day before Confirm.
- [ ] Booking ends on an in-dialog receipt that reconciles to the settlement ticket.
- [ ] An unavailable animal is grouped with its reason and availability date, never silently omitted.
- [ ] A test names the withdrawal gate: an animal inside withdrawal cannot be booked into an earlier slot.

## Core dependencies (out of scope)

- Exact dressing yields, welfare multipliers, plant fees and receivable delay are engine and catalog values; the UI displays them.
- Processor capacity, queue scheduling, acceptance thresholds, transport distance/truck capacity and negotiated payment terms are engine systems or contract-model rules.
- A typed processor/queue/booking read model must exist before the hub can be built; until then the UI shows the generic `send_to_processing` action without inventing slots, yields or payment dates.
