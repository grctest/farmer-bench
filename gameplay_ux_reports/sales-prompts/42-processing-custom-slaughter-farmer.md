# Custom slaughter and processing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/42-processing-custom-slaughter-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `send_to_processing`, `get_processor_queue` and `process_livestock` exist, but there is no processor hub, slot calendar, dressed-value preview or receivable card, so the queue and payment delay are invisible.

## What the prompt asks for

- A processor with a calendar, a queue and rules, not a magic sell button.
- Dressed-value math: live weight, dressing yield, welfare multiplier and the resulting receivable.
- The receivable delay taught plainly: money is owed, then paid on a known day.
- Slot limits and acceptance checks that refuse a delivery with a reason and the next valid action.
- Welfare and timing that visibly change dressed value.
- A queue position that updates when a load is sent.
- A settlement ticket that reconciles to the promised receivable.
- A refused animal returned to the herd with the reason kept on a delivery card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Open processor with slots and queue depth | partial | partial | no | `get_processor_queue` read tool in `tool-index-dialog.tsx`; output is inbox text |
| Book a slot and send an animal | partial | partial | no | `send_to_processing` specialist form; herd select from `entity-options.ts`; `pickupDay` only if required by the schema |
| Acceptance checklist with reasons | no | no | no | Refusals arrive as result codes after submission |
| Dressed-value / welfare preview | no | no | no | No projection or dedicated preview; dry-run details are generic |
| Track a receivable with due day | no | no | no | `TurnContext.finance` (`protocol.ts:607`) has only cash, debt, operating line and NAV |
| Read queue position after sending | partial | partial | no | Queue must be re-read manually through the same read tool |
| Settlement ticket | no | no | no | `TurnResultView.results` (`protocol.ts:681`) has name/code/message only |

## Gaps

- The processor is a tool, not a place: no hub, calendar, slot chips, species list or price-terms card.
- Booking has no preview of dressed weight, yield, welfare multiplier, plant fee, net receivable or payment date.
- Receivables are missing from the context finance projection even though the engine books them; the player cannot see that money is owed or when it arrives.
- Acceptance failures (health, withdrawal, transport) are only post-hoc error codes; no checklist runs before confirmation.
- The queue is a wall of text in the inbox with no position card or expected kill day.
- `process_livestock` (mint a priced inventory lot) and `send_to_processing` (book a receivable) are two different paths with no UI explaining the difference.
- No refusal card keeps the reason and the returned animal's next action.

## Proposed UX

- **Guided Farm, Market board > Processor.** A processor card shows the next open slot, queue depth, accepted species and a `Book a slot` action.
- **Processor hub.** A week calendar as a list of day rows with slot chips (`open`, `booked`, `full`), a queue summary (`3 loads ahead, about 9 days`), and a terms card (dressing-yield band, welfare multiplier, payment delay).
- **Booking dialog.** Animal picker with live weight and a health badge, slot picker, transport option, and a preview panel: expected dressed weight, yield %, welfare multiplier, gross value, plant fee, net receivable and payment date. A warning appears when the slot is far out.
- **Acceptance checklist.** Rows for healthy, out of withdrawal, transport conditions and paperwork, each pass/fail with a reason and a fix link (`View treatment`, `Book day 220`).
- **Queue card** and **receivable card.** The queue card states position, expected kill day and cash day. The receivable card sits in the Finance strip with amount, due day, status and a ticket link.
- **Settlement ticket.** Dressed weight, yield %, welfare band, price, fees and net paid, reconciling to the booking preview.

Primary flow: Processor card -> calendar -> booking dialog -> acceptance checklist -> preview -> confirm -> queue card -> receivable card -> cash day ticket.

## Data and server needs

- Return `get_processor_queue` as structured data (slots, capacity, queue, species) instead of inbox text.
- Add a `receivables` array to `FinanceView` (`protocol.ts:607`) with amount, due day, source and status; the cash-flow observation already tracks them in the engine.
- Add a `processor` projection to `TurnContext`: calendar slots, queue depth, terms, and per-animal eligibility (weight, health, withdrawal).
- Use `PreviewResult.details` for the dressed-value math; if the dry-run does not return it, extend the tool's preview payload.
- Extend `TurnResultView` with a receipt (dressed weight, yield, price, fees, net, due day) or persist the delivery ticket in the inbox.
- Transport distance and truck options come from the logistics projection; herd weights need to be in the herd observation fields.

## Accessibility

- Keyboard path from the processor card to the calendar, booking dialog and confirm.
- Slot states use text, not color; the calendar can be read as a list.
- Weights show lb and kg with a unit toggle; money shows per-head and total.
- The queue position has a text summary, not only a number.
- Reduced motion removes the truck animation; day advance is instant.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can book a slot, send an animal and see the receivable without reading JSON.
- [ ] A delivery with no slot is refused with the next open slot offered.
- [ ] The preview shows dressing yield, welfare multiplier, fees, net receivable and payment date.
- [ ] The receivable appears in Finance with a due date and converts to cash on that day.
- [ ] A refused animal returns to the herd with the reason kept on the delivery card.
- [ ] The ticket reconciles to the receivable that was promised.

## Core dependencies (out of scope)

- Exact dressing yields, welfare multipliers, plant fees and the receivable delay are engine and catalog values; the UI displays them.
- Processor capacity, queue scheduling and acceptance thresholds are engine rules.
- Transport distance and truck capacity come from the logistics system.
- Payment terms negotiated with a processor depend on the contract model.
