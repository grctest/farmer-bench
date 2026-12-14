# Custom grain hauling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-03-custom-hauling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the elevator delivery path is guided and reconcilable, but the haul-crew hire is described in the UI as moving grain, its quotes never reach the dashboard, and the recorded-only truth exists only in engine code and a settlement notice the player never sees.

## What the prompt asks for

- Be radically honest: the hauling hire records crew-days and posts an expense; it does not move grain, change bin stock or create a receivable. Actual delivery happens through the elevator delivery path.
- Let the player discover the service, read the quote (700¢/acre base, peak week 31, capped at 1,750¢/acre), scan nine weeks and book a field in phase M/A/E.
- Prevent the most damaging misunderstanding in the contractor set: paying for a haul crew and believing the grain was delivered.
- Show capacity, reputation, locked cost and the 25% cancellation penalty without pretending the hire is a delivery.
- Guide the player from "I need grain moved" to the real delivery flow first, and present the crew hire as an optional capacity decision.
- Guided Farm: a "Grain to move" card that leads with Elevator Delivery, a secondary "Hire a haul crew" explainer with the recorded-only badge, and a post-booking note pointing to delivery.
- Manual: Market → Contractors → Custom haul, Elevator → Deliver grain, My Bookings with a "Recorded only" chip, More Tools entries.
- AI cockpit: the model's haul booking, the separate delivery call, and any confusion between them made visible.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Delivery as the primary path | partial | partial | no | `Guided haul & settle` lives in the Settlement desk (`settlement-desk.tsx:306-317`) with lots, quantity, bookings and an estimate (`haul-settle-wizard.tsx:95-129`); no Guided card or suggestion leads there |
| Haul crew quotes and peak week 31 | no | no | no | The contractor quote projection has no hauling service (`observe-views.ts:4977-5010`, `contractor-desk.tsx:387-471`), and the booking wizard offers only four services (`contractor-booking-wizard.tsx:16-21`) |
| Recorded-only banner on the service card and confirm | no | no | no | The engine knows it (`hire-contractor.ts:60-64,198-199`), but the contractor desk says Hauling means `Field grain moved to storage.` (`contractor-desk.tsx:42`) |
| Booking posts cost and crew-days, bin unchanged, shown explicitly | partial | partial | no | The engine is correct (`hire-contractor.ts:643,1165-1168`); no panel shows bin stock before/after the hire |
| My Bookings "Recorded only" chip with no delivery status | no | no | no | `recordedOnly` is dropped by `CONTRACTOR_BOOKING_KEYS` (`observation.ts:517-534`); the list shows generic `status · cap · day` (`contractor-desk.tsx:108-116`) |
| Reconciliation of crew cost with delivery revenue | no | no | no | Ticket reconciliation exists for elevator tickets (`settlement-desk.tsx:254`, `ticket-reconcile.ts:36-72`) but nothing links a crew booking to a delivery |
| Cancellation leaves no phantom delivery, and says so | partial | partial | no | Forfeiture is engine-side (`coop-system.ts:576-630`); cancelling is a specialist form (`machinery.ts:1994-2040`) with no "no delivery was created" receipt |
| Quote, total and cancellation penalty previewed | partial | partial | no | The wizard estimate and penalty note exist (`contractor-booking-wizard.tsx:106-122`, `contractor-plan.ts:48-69`), but hauling is not selectable there |
| Delivery moves grain and posts freight/receivable | partial | partial | no | Delivery bookings and the haul/settle chain are real (`haul-plan.ts:5-73`, `integrity-plan.ts:303-327`); the post-delivery receipt is a ticket detail rather than a named delivery card |
| AI distinguishes haul booking from delivery | no | no | partial | The cockpit streams logs (`AIScreen.tsx:170-208`); no structured two-action view |

## Gaps

- The service card actively teaches the wrong thing: `Hauling - Field grain moved to storage.` (`contractor-desk.tsx:42`) contradicts the engine's recorded-only set (`hire-contractor.ts:60-64`).
- The truthful settlement notice ("recorded only - no grain moved; deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot") is written at `coop-system.ts:1271`, but notices are not part of `TurnContext` or any dashboard projection, so nobody sees it.
- `recordedOnly` and `nextEnablingTool: 'haul_load'` are computed in the booking row (`observe-views.ts:4764-4809`) and stripped by the wire projection (`observation.ts:517-534`).
- Hauling is absent from the contractor quote projection and the guided booking wizard, so the 700¢ base, peak week 31 and remaining capacity cannot be read at all.
- The immediate hauling hire validates a lot and bushels but does not reduce the lot, then returns `hauledLotId`, `hauledBushels`, `dest` and `distanceKmBasis` (`hire-contractor.ts:1169-1177`), which reads like a completed haul unless the recorded-only flag is shown beside it.
- No cross-link between the Contractor desk booking and the Settlement desk delivery, so the two halves of the job live in different rooms.
- No "Grain to move" suggestion: `buildSuggestions` only raises bin heating and offers `store-grain` (`suggestions.ts:195-220`), never delivery.
- Cancelling a crew leaves no explicit receipt that no receivable or inventory change was created (`coop-system.ts:576-630`).

## Proposed UX

- **Grain task card** at the top of the Settlement desk and as a Guided suggestion when grain sits in storage: the primary button is "Deliver grain" (elevator, commodity, quantity, truck, receiving window, freight preview). A secondary, quieter "Hire a haul crew" opens the crew market with a `Recorded only` badge.
- **Recorded-only banner** on the haul service card, in the booking dialog, and beside the confirm button: "Hiring a haul crew books capacity and records a cost. It does not move grain. Use Deliver grain for that."
- **Post-booking card**: "Haul crew booked for week 31 - 6 crew-days, $X locked. No grain moved yet." with a "Deliver grain now" button prefilled with the lot, and a "No grain moved" chip in My Bookings.
- **Reconciliation card**: crew cost on one line, actual delivery freight and receivable on the next, and a net line. It matches a booking id to a delivery id when both exist.
- **Cancel receipt**: "Booking cancelled. 25% penalty ($Y) charged and standing -3. No delivery was created." with a link to the delivery screen.
- **Delivery receipt**: tonnes, buyer, freight, receivable and the bin that fell, named after the delivery rather than a raw ticket.
- Primary flow: grain in the bin → Deliver grain → choose elevator, quantity, truck and window → confirm → bin stock falls and the receivable posts → optionally hire a crew for the next window → reconcile.

## Data and server needs

- `ContractorBookingView`: expose `recordedOnly`, `nextEnablingTool` and `enablingApplied` (`protocol.ts:893-911`), which the engine already computes (`observe-views.ts:4764-4809`).
- Contractor quotes for hauling (and the other services now missing from the projection), with `poolCrewDays`, `bookedCrewDays` and `peakWeek` (`contractor-capacity.ts:73-85,311-344`).
- A delivery receipt projection: `deliveryId`, `lotId`, `tonnes`, `buyerId`, `freightCents`, `receivableCents`, `binBefore`, `binAfter`.
- A link from a contractor booking to the delivery that followed it, so the reconciliation card can show both sides.
- Project contractor notices, or a booking status field, so the "recorded only" settlement message reaches the UI (`coop-system.ts:1271`).
- Redaction: crew pools and costs are public; the seeded demand curve stays server-side.

## Accessibility

- The recorded-only badge is text plus icon, never colour alone, and is repeated at the confirm button.
- Delivery and hire screens have distinct headings and accessible names so screen-reader navigation cannot confuse them.
- Charts have data tables; prices carry units and tabular figures.
- Dialogs manage focus and inline errors; the cancel confirm is not the default focus.
- `prefers-reduced-motion` removes transitions (`juice.ts:8-22`).

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain into a bin and knows an elevator can take a delivery.
- **Likely misconception:** "hiring a haul crew moves my grain." The recorded-only banner says the opposite in plain words: it books capacity and records a cost, and Deliver grain moves the grain.
- **First success:** run a delivery first - choose elevator, quantity and truck - and watch bin stock fall while the receivable posts.
- **Teaching order:** the delivery path, then the crew hire as an optional capacity tool, then reconciliation of the two costs.
- **Safe practice:** the hire dialog is clearly optional and the delivery form is non-destructive until confirmed, so the student can compare both paths before spending.

## Usability risks

- **Paying a haul crew and assuming the grain left the bin** - prevention: the recorded-only sentence sits at the confirm button, not only in a help link; recovery: after booking, the card reads "No grain moved" and the delivery task stays open.
- **Trying to sell grain through the crew booking** - prevention: the sale flow always routes through the delivery step; recovery: the UI explains that the crew cannot carry grain and links to delivery.
- **Reading the "Recorded only" chip as a delivery status** - prevention: My Bookings shows the chip and no delivery column; recovery: the reconciliation card matches crew cost to real freight.
- **Cancelling a crew and expecting a phantom delivery** - prevention: the cancel receipt states that no delivery exists; recovery: the UI reports "no delivery was created" after cancellation.
- **Trust risk: the Hauling service blurb promising grain movement** - prevention: replace it with "Books crew capacity; grain is delivered separately"; recovery: the banner and confirm copy repeat the correction.

## Emotional experience and pacing

- **Before:** pressure - the bin is filling and trucking is missing.
- **During:** clarity while the split between capacity and delivery stays visible at every step.
- **After:** understanding when the reconciliation shows crew cost beside actual freight and revenue.
- **Peak and ending:** the truck leaving the bin with its log line is the peak; the season freight table is the ending. Remove the false comfort of "I paid, so it moved."

## Juice and feedback moments

- **Recorded-only banner** (level 1): the banner repeats at the confirm button and the chip appears in My Bookings; reduced motion: same; sound: none.
- **Delivery** (Guided Farm 2 / Manual 1 / AI cockpit 0): the bin level drops and the load log lines appear with freight and receivable; reduced motion: text log only; sound: tailgate clunk, opt-in.
- **Crew booking confirmed** (Guided Farm 2 / Manual 1 / AI cockpit 0): the contract card shows week, crew-days and "Grain not moved yet"; reduced motion: static card; sound: none.
- **Freight reconciliation** (level 1): the net line settles beside hire cost and revenue; reduced motion: same; sound: none.

## Open questions

- Do students need the recorded-only banner on every screen, or does the confirm-button copy carry it?
- Is the hauling crew worth hiring at all if it only costs money and standing, and should the card say what capacity it actually adds?
- Should the delivery form pre-fill from the most recent crew booking to reduce the double-entry?

## Acceptance criteria

- [ ] A student can explain the difference between hiring a haul crew and delivering grain.
- [ ] The recorded-only warning appears on the service card and at confirmation.
- [ ] A haul booking posts cost and crew-days but changes no bin stock, inventory or receivable.
- [ ] Delivery is a separate, complete flow that moves grain and posts freight.
- [ ] The reconciliation shows crew cost beside real delivery revenue.
- [ ] Quote, total and cancellation penalty are previewed.
- [ ] No UI copy or badge implies a haul booking delivered grain.
- [ ] A cancelled booking leaves no phantom delivery.

## Core dependencies (out of scope)

- Whether a haul-crew hire has any gameplay effect beyond cost and standing is a core design question; the UI must not invent an effect.
- The real elevator delivery, freight and receivable settlement are core-owned (`elevator.ts`, `logistics.ts`); the UI presents them as the separate path they are.
- Hauling's quote curve and peak week are core contractor-market values; the dashboard can only display them once the projection publishes them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - The service card actively teaches the wrong thing: `Hauling - Field grain moved to storage.` (`contractor-desk.tsx:42`) contradicts the engine's recorded-only set (`hire-contractor.ts:60-64`). - still open
  - The truthful settlement notice ("recorded only - no grain moved; deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot") is written at `coop-system.ts:1271`, but notices are not part of `TurnContext` or any dashboard projection, so nobody sees it. - still open
  - `recordedOnly` and `nextEnablingTool: 'haul_load'` are computed in the booking row (`observe-views.ts:4764-4809`) and stripped by the wire projection (`observation.ts:517-534`). - still open
  - Hauling is absent from the contractor quote projection and the guided booking wizard, so the 700¢ base, peak week 31 and remaining capacity cannot be read at all. - still open
  - The immediate hauling hire validates a lot and bushels but does not reduce the lot, then returns `hauledLotId`, `hauledBushels`, `dest` and `distanceKmBasis` (`hire-contractor.ts:1169-1177`), which reads like a completed haul unless the recorded-only flag is shown beside it. - still open
  - No cross-link between the Contractor desk booking and the Settlement desk delivery, so the two halves of the job live in different rooms. - still open
  - No "Grain to move" suggestion: `buildSuggestions` only raises bin heating and offers `store-grain` (`suggestions.ts:195-220`), never delivery. - still open
  - Cancelling a crew leaves no explicit receipt that no receivable or inventory change was created (`coop-system.ts:576-630`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
