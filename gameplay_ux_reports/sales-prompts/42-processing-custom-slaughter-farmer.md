# Custom slaughter and processing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/42-processing-custom-slaughter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `send_to_processing` books a real receivable against processor slot capacity and `get_processor_queue` reads the queue, but there is no processor hub, slot calendar, dressed-value preview or receivable card, so the queue and the payment delay are invisible until cash appears.

## What the prompt asks for

- A processor that is a place with a calendar, a queue and rules, not a magic sell button.
- Dressed-value math shown: live weight, dressing yield, welfare multiplier and the resulting receivable.
- The receivable delay taught plainly: money is owed, then paid on a known day.
- Slot limits and acceptance checks that refuse a delivery with a reason and the next valid action.
- Welfare and timing visibly changing dressed value.
- A queue position that updates when a load is sent.
- A settlement ticket that reconciles to the promised receivable.
- A refused animal returned to the herd with the reason kept on a delivery card.
- An empty state: "No animals ready for processing. Raise an animal to market weight first."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processor hub with slots and queue depth | no | partial | no | `get_processor_queue` (`markets.ts:2058`) renders as inbox text through the specialist form; no hub |
| Book a slot and send an animal | partial | partial | no | `process-livestock` (`action-catalog.ts:790-795`) maps to `send_to_processing` (`markets.ts:1390`); `pickupDay` is an optional form field |
| Acceptance checklist before confirming | no | no | no | `processorDeliveryAcceptance` (`livestock-processing.ts:964`) runs server-side; reasons return only after `DELIVERY_REJECTED` (`markets.ts:1730-1745`) |
| Dressed-value / welfare preview | no | partial | no | Dry-run details are generic (`action-dialog.tsx:264-356`); no dressed weight, net receivable or payment date |
| Receivable with due day and status | no | no | no | The item is posted to `state.scheduled` (`markets.ts:1843-1860`), and `scheduled` is skipped by the record projection (`records.ts:18-30`); `TurnContext.finance` has no receivables |
| Queue position after sending | no | partial | no | Queue must be re-read through the same read tool; no position card |
| Settlement ticket reconciling to the receivable | no | no | no | `TurnResultView.results` (`protocol.ts:1231-1238`) carries name/code/message and flat details only |
| Refusal card keeping the reason | no | partial | no | The reason is in the result message; nothing persists on a delivery card |
| Processor standing visible | no | partial | no | `observe-views.ts:1571-1586` publishes processor standing, but `buyerTermsView` (`observation.ts:413-422`) drops every processor key |
| Empty state | no | no | no | No processor surface exists |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, inbox text or a flat fact; no = nothing in the dashboard.

## Gaps

- No processor place. The Animals desk's Sell tab shows only a cull quote (`animals-desk.tsx:730-744`); the processor queue lives in a read tool, and `send_to_processing` is one of three quick actions per herd at best (`animals-desk.tsx:802-805`).
- No slot calendar. `processorDeliverySlots` assigns accepted and queued slots by ready day, welfare and priority (`livestock-processing.ts:806-890`) and `processorCapacityForState` (`:146`) knows the daily head capacity, but none of it is projected.
- No preview of the money: the payout is built from carcass grade, welfare multiplier, transport outcome, processor standing and the late-sale haircut (`markets.ts:1690-1830`), and the result carries `payoutCents`, `dueDay`, `welfareMultiplier`, `carcassGrade` and `processorStandingDelta` (`:1950-1990`) - all dropped after the turn.
- The receivable is invisible. The scheduled `processing` item (`markets.ts:1843-1860`) is deliberately skipped by `records.ts:18-30`, so a player cannot see that money is owed or on which day it arrives until cash posts.
- Acceptance is post-hoc. Withdrawal, weight bounds, welfare floor and capacity are checked inside the handler (`markets.ts:1710-1780`); there is no pre-flight checklist or `nextSlotDay` offered before the refusal.
- Processor standing is projected by the engine but discarded by the typed wire view (`observation.ts:413-422`), so the player cannot see that welfare or delivery history changes the terms multiplier.
- `process_livestock` and `send_to_processing` are two different economic paths (inventory lot versus receivable) with no copy explaining the difference.
- No delivery card persists a refusal, and no ticket reconciles the promised receivable to the settled payout.

## Proposed UX

- **Processor hub** (Animals desk > Processing panel): a week strip of slot chips (`open`, `booked`, `full` as text), queue depth (`3 loads ahead, about 9 days`), accepted species, and a price-terms card (dressing band, welfare multiplier, payment delay). One panel, collapsed by default to a single summary row with `Open processor`.
- **Booking sheet** from an animal card's `Send to processing`: animal picker with live weight and health badge, slot picker from the week strip, transport condition, and a preview block: `1,340 lb live -> 831 lb dressed (62%) · welfare ×1.04 · plant fee $18 · net receivable $1,905 · cash on day 228`.
- **Acceptance checklist** in the same sheet: animal healthy, withdrawal clear, weight within bounds, transport conditions met, slot capacity - each row `pass / fail` with a reason and a fix (`Book day 220`, `View treatment`, `Reduce head`).
- **Queue card** on the herding panel after sending: `In queue: 3 loads ahead; kill day 214; 14-day payment -> cash day 228`.
- **Receivable card** in the Finance strip: amount, due day, status (`owed` / `paid`), source link to the delivery ticket. Collection is disabled before the due day with the date shown.
- **Delivery ticket** on settlement: dressed weight, yield %, welfare band, grade, price, fees, net paid - reconciled against the receivable that was promised.
- **Refusal card**: stays attached to the animal, states the reason and the next valid action, and confirms the animal is back in the herd.
- Primary flow: Animals -> herd -> `Send to processing` -> booking sheet -> acceptance -> preview -> confirm -> queue card -> receivable card -> ticket.

## Data and server needs

- A typed `processor` projection: capacity head/day, used today, slot plan (day, accepted, queued), price terms, processor standing and terms multiplier, and accepted species.
- A `receivables` projection in `TurnContext.finance` (or a typed slice) from `state.scheduled` entries of kind `processing`: id, amount, due day, due year, source herd, status. Today `scheduled` never reaches the dashboard (`records.ts:18-30`).
- Surface `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier` and `processorDeliveryStanding` in `BuyerTermsView` (`protocol.ts:786-790`, `observation.ts:413-422`) instead of dropping them.
- Return the booking receipt (`pickupDay`, `dueDay`, `payoutCents`, `carcassGrade`, `welfareMultiplier`, `transportScore`, `processorSettlementLagDays`) into `ToolEnvelopeSummary.details` (`protocol.ts:1231-1238`) so the ticket can reconcile.
- Keep caller-supplied `avgWeightKg`, `grade`, `capacityHead` and `dailyCapacityHead` echoed as `ignoredArgs` (`markets.ts:1701-1710`); the UI only shows engine-derived values.

## Accessibility

- Slot states use text (`open`, `booked`, `full`) plus shape, never colour alone; the week strip has a list alternative.
- Weights carry `lb` and `kg`, money carries per-head and total, and the payment date is written as both `day 228` and a relative `in 14 days`.
- Keyboard path: herd -> Send to processing -> animal -> slot -> checklist -> preview -> confirm, with focus trapped in the sheet.
- The queue position has a text summary (`3 loads ahead, about 9 days`).
- Reduced motion removes the truck animation and makes the day advance instant.

## Player mental model and learnability

- **Prerequisites:** the student owns a market-weight animal and has seen a receivable or delayed payment elsewhere in finance.
- **Likely misconception:** sending an animal to the processor pays immediately. The preview must show `net receivable` and `cash on day N` before the confirm button.
- **First success:** book a slot, send one animal, watch the receivable appear in Finance with a due day, and see it clear to cash on that day.
- **Teaching order:** processor card and slots -> booking with the preview -> queue and kill day -> the receivable -> settlement on the due day -> welfare's effect on price.
- **Safe practice:** one species and one slot in a guided booking where the receivable clearing is shown in the same flow; the queue read is one click from the booking.

## Usability risks

- **Booking into a full day** - prevention: the calendar shows open, booked and full slots before the player chooses; recovery: the refusal offers the next open slot with a `Book day 220` button.
- **Sending an animal in withdrawal** - prevention: the acceptance checklist flags the withdrawal with its clear date and the sale-block banner already used on the herd page (`animals-desk.tsx:299-313`); recovery: `View treatment` and a later slot.
- **Expecting cash before the due day** - prevention: the queue card states `14-day payment means cash on day 228`; recovery: the receivable card disables collection until that day and explains why.
- **Trust risk - a dressed-value estimate read as final** - prevention: the preview shows a range labelled `estimate` with the welfare multiplier; recovery: the ticket shows actual grade, yield and net against the promised receivable, and a mismatch is shown as a mismatch.

## Emotional experience and pacing

- **Before:** stewardship pride mixed with logistics.
- **During:** planning focus on slots and queue position.
- **After:** patience while the receivable is owed, then relief when it clears.
- **Peak and ending:** the delivery ticket is the peak; the receivable clearing in Finance is the ending. Remove anxiety: the payment date is known from the start.

## Juice and feedback moments

- **Booking confirmed** (level 2): the slot chip fills on the calendar and the queue position appears; reduced motion: instant chip; sound: none.
- **Animal departs** (level 1): the herd card updates with a transport note; reduced motion: list update; sound: none.
- **Queue advances** (level 1): the queue card updates its position and expected kill day; reduced motion: text update; sound: none.
- **Receivable clears** (level 3, milestone): the receivable card converts to cash on the due day with the ticket; reduced motion: static posting; sound: a bank chime, opt-in.

## Open questions

- Is the receivable delay felt as realistic patience or as an unexplained wait?
- Do students understand the welfare multiplier before the first booking preview?
- Should queue pressure be visible on the herd card earlier, before a booking is opened?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A booking can be made from an animal card without typing a herd id or a slot day.
- [ ] A delivery with no available slot is refused with the next open slot offered.
- [ ] The preview shows dressing yield, welfare multiplier, fees, net receivable and payment date before confirmation.
- [ ] The receivable appears in Finance with a due date and converts to cash on that day.
- [ ] The queue depth is visible before booking and updates after sending.
- [ ] A refused animal is confirmed returned to the herd and the reason stays on its card.
- [ ] The settlement ticket reconciles to the receivable that was promised.
- [ ] Welfare condition visibly changes the dressed value or the acceptance result.

## Core dependencies (out of scope)

- Exact dressing yields, welfare multipliers, plant fees and receivable delay are engine and catalog values; the UI displays them.
- Processor capacity, queue scheduling and acceptance thresholds are engine rules.
- Transport distance and truck capacity come from the logistics system.
- Payment terms negotiated with a processor depend on the contract model.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No processor place. The Animals desk's Sell tab shows only a cull quote (`animals-desk.tsx:730-744`); the processor queue lives in a read tool, and `send_to_processing` is one of three quick actions per herd at best (`animals-desk.tsx:802-805`).
  - No slot calendar. `processorDeliverySlots` assigns accepted and queued slots by ready day, welfare and priority (`livestock-processing.ts:806-890`) and `processorCapacityForState` (`:146`) knows the daily head capacity, but none of it is projected.
  - No preview of the money: the payout is built from carcass grade, welfare multiplier, transport outcome, processor standing and the late-sale haircut (`markets.ts:1690-1830`), and the result carries `payoutCents`, `dueDay`, `welfareMultiplier`, `carcassGrade` and `processorStandingDelta` (`:1950-1990`) - all dropped after the turn.
  - The receivable is invisible. The scheduled `processing` item (`markets.ts:1843-1860`) is deliberately skipped by `records.ts:18-30`, so a player cannot see that money is owed or on which day it arrives until cash posts.
  - Acceptance is post-hoc. Withdrawal, weight bounds, welfare floor and capacity are checked inside the handler (`markets.ts:1710-1780`); there is no pre-flight checklist or `nextSlotDay` offered before the refusal.
  - Processor standing is projected by the engine but discarded by the typed wire view (`observation.ts:413-422`), so the player cannot see that welfare or delivery history changes the terms multiplier.
  - `process_livestock` and `send_to_processing` are two different economic paths (inventory lot versus receivable) with no copy explaining the difference.
  - No delivery card persists a refusal, and no ticket reconciles the promised receivable to the settled payout.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
