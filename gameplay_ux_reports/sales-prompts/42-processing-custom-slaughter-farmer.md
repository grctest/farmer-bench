# Custom slaughter and processing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/42-processing-custom-slaughter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the processor is real in the engine (daily capacity, slot planning, acceptance checks, welfare-adjusted payout, a booked receivable that clears to cash) and the herd card offers the action with a sale-block reason, but there is no processor hub, calendar, queue card or receivable card; the player meets the math only inside a generic form and a generic receipt.

## What the prompt asks for

- A Processor card on the Market board with the next available slot, queue depth and dressed-value estimate.
- A booking dialog with an animal picker, a slot picker, transport, and a preview: dressed weight, welfare multiplier, plant fee, net receivable and payment date.
- An acceptance checklist: healthy, within withdrawal, transport conditions, paperwork - each pass/fail with a reason and a fix.
- A queue card that separates slot day, expected kill day and payment day.
- A receivable card in Finance: amount, due day, status, link to the delivery ticket.
- A settlement ticket: dressed weight, yield %, welfare band, price, fees, net paid, reconciling to the receivable.
- Refusals kept on the delivery card with the reason and the next valid action; the animal returned, not lost.
- Bounded head count, animal and slot pickers by name, and a read-only payment date.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processor card with slots, queue, terms | no | no | no | Capacity and slot planning exist (`livestock-processing.ts:146-175`, `:806-890`) but are never projected as a card |
| Booking calendar / next open slot | partial | partial | no | A full day returns `NO_DELIVERY_SLOT` with the whole `slotPlan` (`markets.ts:1560-1590`); no calendar to browse |
| Animal picker with reasons | partial | partial | no | The herd card offers `Send animals to processing` with a sale-block reason (`animals-desk.tsx:3025-3035`, `:3047-3070`); the dialog uses a herd picker |
| Acceptance checklist before commit | partial | partial | no | Withdrawal/quarantine/standstill gates return a code, reason and days remaining (`markets.ts:1500-1540`); delivery acceptance reasons appear only on refusal (`markets.ts:1723-1750`) |
| Preview of dressed value, welfare, fee, net, date | partial | partial | no | Dry-run details carry `payoutCents`, `dueDay`, `welfareMultiplier`, `processorSettlementLagDays`, `deliveryAcceptance` (`markets.ts:1960-2012`); the dialog renders a generic ticket (`action-dialog.tsx:983-1050`) |
| Queue card (position, kill day, payment day) | no | no | no | The receivable is a scheduled item; no queue view reads it |
| Receivable card with due day and status | partial | partial | no | The Obligations list shows the scheduled item's amount and due day (`finance-desk.tsx:1544-1604`, `observe-alerts.ts:528-554`); no dedicated card |
| Settlement ticket reconciling to the receivable | partial | partial | no | The pickup settles into cash (`market-system.ts:1144-1180`); the receipt is the generic money-line stage |
| Refusal keeps the reason and returns the animal | partial | yes | no | Every gate runs before head is removed (`markets.ts:1506-1560`, removal at `:1844`); refusal payloads carry the reasons |
| Welfare multiplier visible | partial | partial | no | Welfare badge with band, score and multiplier on the herd card (`animals-desk.tsx:2960-2990`) |
| AI cockpit processing queue | no | no | no | No processor data in the cockpit |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- The processor is a place with a calendar, a queue and rules in the engine, but the dashboard shows it as one button on a herd card.
- The payment delay - the prompt's central lesson - is invisible at booking: the receivable's due day appears only as an undated-looking row in Obligations, labelled by its kind (`Processing`) among payables.
- The dressed-value math (live weight x dressing yield x welfare multiplier x standing x grade) is never laid out; only the final `payoutCents` lands in a money line.
- The acceptance checks are a refusal, not a checklist: the player learns the withdrawal rule by being rejected.
- The transport condition is a free-text field (`transportCondition: { label: 'Transport condition', hint: 'e.g. clean, closed, chilled; the engine validates the band.' }`, `action-fields.ts:874-884`) for what should be a three-way choice.
- There is no queue: the slot day, the expected kill day and the payment day are collapsed into one `dueDay`.
- A processor refusal lists reasons in the outcome banner but nothing persists on a delivery card.
- The receivable is not distinguishable from a payable in the Finance list, and the NAV breakdown shows only a receivables bucket.
- The processor's standing is recorded (`reputation.ts:315-378`) and appears on the buyer board only after a first delivery.

## Proposed UX

- **Processor card (Market desk).** `Northside Processor · beef, swine, sheep`, `Next open slot: day 214 (2 places)`, `Queue: 3 loads ahead, about 9 days`, `14-day payment terms`, and `Dressed value today: $1,180-$1,240 per head (estimate)`. One primary verb: `Book a slot`.
- **Booking dialog.** Animal picker grouped `Available` / `Unavailable`, each unavailable row with its reason and date (`Under withdrawal until day 212`), showing tag, species, live weight and health badge. Slot picker listing day, remaining places and queue depth. Transport picker (`Own truck · 8 head · 92%`, `Hauler`). Preview block before Confirm: `Live weight 1,150 lb -> dressed 713 lb at 62% (range 60-64%)`, `Welfare ×1.04 (good 78)`, `Plant fee $48`, `Net receivable $1,986`, `Payment day 228 (14 days after kill)`. Dressed weight and value are a range tagged `estimate`; the payment date is exact and read-only.
- **Acceptance checklist in the same block.** `Healthy`, `No withdrawal (clears day 212)`, `Transport within 8 h`, `Paperwork` - each `[ok]` or `[fix]` with the reason and the button that resolves it (`View treatment`, `Choose a later slot`).
- **Queue card (Animals desk).** `In queue: 3 loads ahead · slot day 214 · expected kill day 217 · cash day 231`, updated as the queue moves.
- **Receivable card (Finance, Receivables group).** `$1,986 · due day 231 · from Northside Processor (2 steers)`, with `Collect` disabled until the due day and a link to the delivery ticket. It is grouped apart from payables.
- **Settlement ticket.** `Dressed 706 lb · yield 61.4% · welfare good · $/lb · grade A · plant fee · net paid $1,962`, with `promised $1,986` beside it and the difference explained (late-sale discount or grade).
- **Refusal card.** Stays on the delivery until resolved: `Plant refused this load: condition below the acceptance threshold`, `Returned to farm · transport cost $120`, and the next valid action.
- **Primary flow:** Animals -> herd -> Send to processing -> animal and slot -> checklist and preview -> Confirm -> queue card -> receivable card -> cash on the due day -> ticket.
- **Empty state:** `No animals ready for processing. Raise an animal to market weight first.`

## Data and server needs

- A typed processor view: `dailyCapacityHead`, `usedToday`, accepted species, `queueDays`, `settlementLagDays`, `paymentTermsMultiplier`, `nextSlotDay`, slot list with remaining places (`livestock-processing.ts:146-175`, `:806-890`; `markets.ts:1560-1590`).
- The booking details already returned (`markets.ts:1960-2012`) need to be first-class fields: `payoutCents`, `dueDay`, `dueYearIndex`, `welfareMultiplier`, `carcassGrade`, `gradeMultiplier`, `processorStandingDelta`, `transportPayoutMultiplier`, `deliveryAcceptance`.
- A receivable view derived from scheduled items of `kind: 'processing'`: id, amount, due day, species, head, status (`market-system.ts:1144-1180`; `observe-alerts.ts:528-554`).
- Keep the receivable out of the Obligations (payables) list or label its direction; today it renders as one more deadline row (`finance-desk.tsx:1544-1604`).
- Convert `transportCondition` to a three-way picker in `action-fields.ts:874-884`.
- Redaction: publish the welfare multiplier and grade; keep the plant's internal acceptance draw hidden.

## Accessibility

- Keyboard path from the processor card to the calendar, booking dialog and confirm; Escape closes with a discard guard and returns focus to the card.
- Slot states use text (`open`, `booked`, `full`), not only colour; the calendar can be read as a list of day rows.
- Weights show lb/kg with a unit toggle; money shows per-head and total.
- The queue position has a text summary (`3 loads ahead, about 9 days`).
- Reduced motion removes the truck animation; the day advance is instant.
- At 360 px the calendar collapses to a vertical day list and the booking preview stacks above a sticky footer with no horizontal overflow.
- Axe reports no serious or critical violations with the booking dialog open; slot chips announce state and day (`Day 214, 2 places open`) and every disabled animal keeps its reason in text.

## Player mental model and learnability

- **Prerequisites:** the student owns a market-weight animal and understands that a receivable arrives later.
- **Likely misconception:** sending an animal to the processor pays immediately. Payment is delayed by a known number of days, and the dressed value depends on yield and welfare.
- **First success:** book a slot, send one animal, and watch the receivable appear in Finance with a due day and then clear to cash.
- **Teaching order:** processor card and slots, booking with the preview, queue and kill day, the receivable, settlement on the due day, welfare's effect.
- **Safe practice:** one species and one slot in a guided booking where the receivable clearing is shown in the same flow.

## Usability risks

- **Booking into a full day** - prevention: the calendar shows open, booked and full slots; recovery: the refusal offers the next open slot with a `Book day 220` button.
- **Sending an animal in withdrawal** - prevention: the checklist flags withdrawal with the clear date; recovery: `View treatment` and a later slot.
- **Expecting cash before the due day** - prevention: the queue card says `14-day payment means cash on day 228`; recovery: the receivable card disables collection until then.
- **Trust risk: trusting a dressed-value estimate as final** - prevention: the preview shows a range with the welfare multiplier; recovery: the settlement ticket shows actual yield and net paid against the promised receivable.
- **An unavailable animal shown as selectable with no reason** - prevention: the picker groups available and unavailable animals with the withdrawal end date written under each; recovery: the date resolves into `Book day 212` from the same row.
- **A booked slot read as a guaranteed kill day** - prevention: the queue card separates slot day, kill day and payment day; recovery: the receivable updates when the queue moves.
- **The receivable read as cash available now** - prevention: `due day 228` sits beside the amount and collection is disabled; recovery: the due day is repeated on the booking receipt.
- **A plant refusal read as the animal being lost** - prevention: the refusal says `returned to farm` with the transport cost; recovery: the delivery card keeps the reason and the animal is back in the herd.

## Emotional experience and pacing

- **Before:** stewardship pride mixed with logistics.
- **During:** planning focus on slots and the queue.
- **After:** patience while waiting for the receivable, then relief when it clears.
- **Peak and ending:** the settlement ticket is the peak; the receivable clearing in Finance is the ending. Remove anxiety: the payment date is known from the start.

## Juice and feedback moments

- **Booking confirmed** (level 2): the slot chip fills on the calendar and the queue position appears; reduced motion: instant chip; sound: none.
- **Animal departs** (level 1): the animal leaves the herd card with a transport note; reduced motion: list update; sound: none.
- **Queue advances** (level 1): the queue card updates its position and expected kill day; reduced motion: text update; sound: none.
- **Receivable clears** (level 3, milestone): the receivable converts to cash on the due day with the ticket; reduced motion: static posting; sound: a bank chime, opt-in.

## Open questions

- Is the receivable delay felt as realistic patience or as an unexplained wait?
- Do students understand the welfare multiplier before the first booking preview?
- Should queue pressure be visible earlier, for example on the processor card?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can book a slot, send an animal and see the resulting receivable without reading JSON.
- [ ] A delivery with no available slot is refused with the next open slot offered.
- [ ] The preview shows dressing yield, welfare multiplier, fees, net receivable and payment date before confirmation.
- [ ] The receivable appears in Finance with a due date and converts to cash on that day.
- [ ] The queue depth changes when a load is sent and is visible before booking.
- [ ] A refused animal is returned to the herd and the reason is kept on the delivery card.
- [ ] The settlement ticket reconciles to the receivable that was promised.
- [ ] Welfare condition visibly changes the dressed value or the acceptance result.
- [ ] No raw tool name, JSON, animal id or slot id appears on the hub, dialog or ticket; animals are named by tag and species.
- [ ] Head count is bounded by the eligible animals and the slot's remaining places, whole-numbered, unit-labelled and defaulted.
- [ ] An unavailable animal is grouped with its reason and the date it becomes available, never silently omitted.
- [ ] A test names the withdrawal gate: an animal inside a withdrawal period cannot be booked into an earlier slot.

## Core dependencies (out of scope)

- Exact dressing yields, welfare multipliers, plant fees and the receivable delay are engine and catalog values (`livestock-processing.ts:35-60`, `:931-1025`); the UI displays them.
- Processor capacity, queue scheduling and acceptance thresholds are engine rules (`livestock-processing.ts:62-175`, `:806-890`).
- Transport distance and truck capacity come from the logistics system.
- Payment terms negotiated with a processor depend on the contract model.
