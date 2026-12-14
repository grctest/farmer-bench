# Elevator buyer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-14-elevator-buyer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk now has a guided sale wizard, per-lot quality detail, a buyer comparison, an elevator queue and capacity readout, and an itemized settlement preview, but the elevator still has no slot calendar or booking flow, operating hours are dropped in projection, and wet-lot, standing and ticket-paid states are not closed loops.

## What the prompt asks for

- Make a grain sale a transparent ticket: gross, shrink, dockage, grade, handling, freight and net.
- Teach quality: wet grain is rejected or docked, and drying before the sale can pay.
- Make the elevator a real place: operating hours, finite slots, a queue shared with NPC farms.
- Make standing matter for price and terms, and make it earnable.
- Keep the buyer a counterparty with no invented person or home life.
- Provide the Elevator screen, the Sell grain flow, the Slot calendar, the Queue board and the Settlement ticket.
- Support booking a slot, selling, drying a lot, negotiating, reading the ticket, checking standing and rebooking a lost slot.
- Preview every deduction as a line with its reason, plus "if you dry first, you'd gain about $X".
- Warn about high-moisture rejection, closing hours and contested slots.
- Track the queue and post the ticket after commitment; the journal records the net and the standing change.
- A replayed ticket is impossible: the receipt says paid once and stays paid.
- Recover from wet lots, out-of-hours, lost slots, excessive dock, replayed tickets and low standing.
- In AI mode, show the sale decision, the negotiation and the final net.
- Keep the ticket a real table, moisture and grade as numbers plus words, queue position as text plus an ETA range, a keyboard slot calendar with a list view, consistent money columns and reduced motion.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Elevator screen with standing, hours and capacity | partial | no | no | Buyer board and queue (`market-depth.tsx:252-379`); operating hours are dropped in `observation.ts:348-365` |
| Book a slot | no | partial | no | `schedule_delivery` is a specialist tool (`logistics.ts:1306`); no calendar or booking UI |
| Sell grain with an itemized ticket preview | partial | partial | no | Guided wizard (`grain-sale-wizard.tsx:55-172`) estimates only base, haircut, net quote and gross (`sale-estimate.ts:13-43`); the dialog itemizes engine details when present (`action-dialog.tsx:264-365`) |
| Dry a lot before selling | no | partial | no | `manage_storage` drying is a specialist tool; no gain comparison on a wet lot |
| Negotiate with rounds | no | partial | no | Generic negotiation action (`action-catalog.ts:806-810`); no rounds panel |
| Queue board with your position and ETA | partial | no | no | Aggregate `queueDays` and booked units only (`market-depth.tsx:337-346`); no player position or ETA |
| Settlement ticket in records | partial | partial | no | Itemized board (`market-depth.tsx:397-457`) and record-detail preview (`market-desk.tsx:809-821`); no paid stamp or ticket number |
| Buyer standing and its price effect | partial | partial | no | Band, score and multiplier (`market-depth.tsx:271-282`), comparison table (`:284-320`); no reason or history |
| Wet-lot, out-of-hours and contested warnings | partial | no | no | Moisture is a lot column (`market-depth.tsx:149`); no rejection rule, hours or contention |
| Ticket replay guard | no | no | no | No receipt surface asserts paid status |
| AI sale decision view | no | no | partial | `AIScreen.tsx:343-353` and `:806-899` are a raw log stream and timeline |

## Gaps

- `src/_elysia/app/src/sessions/observation.ts:348-365` maps the elevator slice but drops `operatingHoursPerDay` and `deliverySlots`, which the engine publishes (`observe.ts:2158-2159`); `ElevatorView` (`protocol.ts:738-760`) has no field for them.
- `src/_astro/src/components/game/market-depth.tsx:337-376` shows the farm-wide queue and capacity, but not the player's booked slot, queue position, ETA range or unload window.
- No slot calendar or booking dialog exists; `schedule_delivery` is only reachable as a specialist form in the tool list.
- `src/_astro/src/game/sale-estimate.ts:13-43` collapses the quote to base price, one haircut and net; moisture shrink, dockage, grade discount, handling, freight and drying never appear as separate lines, and no "dry first" comparison is offered.
- `src/_astro/src/components/game/grain-sale-wizard.tsx:71-87` labels the ticket an estimate, which is honest, but the rows are too few to teach why the net is lower than the gross.
- `src/_astro/src/components/game/market-depth.tsx:397-457` itemizes a preview when the engine returns settlement details, yet it has no ticket id, paid stamp or replay guard, and `market-desk.tsx:809-821` reduces a record to quantity times price.
- `src/_elysia/app/src/protocol.ts:711-731` types standing as id, score, band and multiplier only; the elevator row cannot explain what moved the band or what would improve it.
- `src/_astro/src/components/game/market-depth.tsx:52-215` shows storage risk inside the quality detail, but a wet lot's rejection rule and drying gain are not visible on the row or in the wizard.
- `src/_astro/src/components/game/market-desk.tsx:686-735` stacks many engine slices (positions, auctions, culls, disposal, co-op patronage) as generic fact lists, so real elevator tasks compete with noise.

## Proposed UX

- **Elevator drawer (Guided, from a lot or the Market desk):** buyer name, standing "71 - Good" with "Good: 2% better price", operating hours, today's capacity, your slot and the queue, with Sell, Slots and Queue as three tabs.
- **Slot calendar:** a week grid with each slot's capacity and booked units, your bookings marked, NPC contention hatched, and a list-view toggle. Booking shows the load size and confirms; a taken slot is disabled with "Full - next free slot Thursday 07:00".
- **Queue board:** your position, the ETA as a range ("45-70 min, estimate"), and the unload window. The ETA is labelled an estimate, not a promise.
- **Sale preview ticket:** real rows for gross, moisture shrink, grade discount, dockage, handling, freight, drying if requested and net, each with a plain "why" line. A moisture disposition row says "18%, too wet - the elevator will reject this lot" with Dry and See other buyers.
- **Dry-first comparison:** "If you dry first: about $X more net, costs $Y and 1 day" drawn from the drying preview, never invented.
- **Settlement ticket:** final receipt with ticket number, date, line items, net and a Paid stamp that stays paid; opening a paid ticket shows the original and no new payment action.
- **Negotiation panel:** rounds left, the buyer's move, the relationship bar and the expiry, with the resulting net recalculated on the same screen.
- **Low standing:** "Terms are worse at this standing" with the concrete actions that would improve it.
- **Primary flow:** the lot says Ready to sell -> Sell -> pick lot and slot -> preview the ticket -> adjust (dry, change buyer) or Confirm -> the queue board tracks position -> the ticket posts and the journal records the net.

## Data and server needs

- Extend `ElevatorView` (`protocol.ts:738-760`) with `operatingHoursPerDay`, `deliverySlots`, the player's booked slot, queue position, ETA range and unload window; stop dropping them in `observation.ts:348-365`.
- Add open settlement tickets to `SalesDeskView` with ticket id, day, gross, shrink, dockage, grade, handling, freight, drying, net and a paid flag.
- Add standing history and a reason to the buyer view, not just the current band and multiplier.
- Extend `PreviewResult` for sale and drying tools with the itemized ticket lines and the dry-first comparison; the engine already computes settlement details.
- Surface contested slots, closing times and moisture rejection as warnings before Confirm.
- Emit paid or receivable tickets as durable records and keep a replay guard visible in the UI.
- Reuse `/preview`; `GET /api/sessions/:sessionId/elevator` and `GET /api/sessions/:sessionId/settlements/:ticketId` would make the drawer and receipt refreshable.

## Accessibility

- The ticket is a real table with labelled rows and a total, readable by a screen reader.
- Moisture and grade are numbers plus words ("18%, too wet").
- Queue position is text plus an ETA range, and the ETA is labelled an estimate.
- The slot calendar is keyboard-navigable and has a list view.
- Money columns align and use one currency format everywhere.
- Reduced motion removes the truck or queue animation; the queue list remains.

## Player mental model and learnability

- **Prerequisites:** the student knows a harvested lot can be sold and that quality varies. They do not need to know shrink or dockage - the ticket teaches them line by line.
- **Likely misconception:** the elevator pays the market price for whatever is brought. Moisture shrink, dockage, grade and handling all come off the gross, and a wet lot is rejected or heavily docked - the preview must show this before the truck is unloaded.
- **First success:** sell one dry lot and explain the net from the ticket rows, not from a single total.
- **Teaching order:** the sale flow -> the ticket preview -> drying -> the slot and queue -> negotiation and standing. The first sale is spot, dry and queue-free.
- **Safe practice:** a wet lot is rejected before it costs anything, a lost slot is rebookable, and a paid ticket cannot be replayed - mistakes are recoverable but not exploitable.

## Usability risks

- **Bringing a wet lot** - prevention: the preview flags "18%, too wet" with the rejection rule and the drying comparison; recovery: `Dry` or `See other buyers` without losing the lot.
- **Double-booking or losing a slot** - prevention: the queue board shows position and the calendar marks contention; recovery: `Rebook` from the board.
- **Replaying a ticket** - prevention: the receipt is stamped Paid and stays paid; recovery: Records shows the original receipt.
- **Trust risk: reading a dock as an error or a cheat** - prevention: every deduction row has a why line and negotiation is offered when rounds remain; recovery: renegotiate or accept with the net recalculated on the same screen.
- **Reading the queue ETA as a promise** - prevention: the ETA is a labelled range; recovery: the ticket timestamps show the actual wait.

## Emotional experience and pacing

- **Before:** anticipation with a loaded truck, and mild worry about deductions.
- **During:** the queue wait, made tolerable by a legible preview - the student should know the net before delivery.
- **After:** the satisfaction of a settled ticket with no surprises.
- **Peak and ending:** the settled ticket is the peak and the ending together. Remove the feeling that deductions are arbitrary.

## Juice and feedback moments

- **Ticket settles** (level 2): each line fills in order and the net lands with a Paid stamp; reduced motion: the final table appears whole; sound: none.
- **Queue advances** (level 1): the position number decreases and the ETA range shortens; reduced motion: same; sound: none.
- **Negotiation round** (level 1): the rounds counter ticks down and the buyer's move appears; reduced motion: same; sound: none.
- **Moisture warning** (level 1): the moisture row turns to Warning with "too wet" and the drying comparison appears; reduced motion: same; sound: none.

## Open questions

- Can a student explain shrink and dockage after one ticket, or do they need a worked example?
- Is the queue a meaningful cost or dead time?
- Should the drying gain estimate be shown on every wet lot, or only when drying is affordable?
- Does standing ("Good: 2% better price") read as earned, or as a random modifier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can sell a lot and explain the net from the ticket without reading JSON.
- [ ] Moisture, grade, dockage and handling are visible before the player commits.
- [ ] Operating hours and slot contention are visible, and a slot cannot be double-booked.
- [ ] Standing affects terms and the effect is stated.
- [ ] A ticket cannot be replayed for a second payment.
- [ ] A rejected or docked lot shows a specific reason and a next action.

## Core dependencies (out of scope)

- Handling fees, moisture shrink, grade discounts, dockage, hours, queue draws, slot allocation and negotiation profile math are engine rules. The UX presents them.
- The buyer counterparty is a reputation key with no named person in the catalog; showing a buyer staff identity would require catalog work.
- No home-life dimension exists for the buyer, and none should be designed.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_elysia/app/src/sessions/observation.ts:348-365` maps the elevator slice but drops `operatingHoursPerDay` and `deliverySlots`, which the engine publishes (`observe.ts:2158-2159`); `ElevatorView` (`protocol.ts:738-760`) has no field for them. - still open
  - `src/_astro/src/components/game/market-depth.tsx:337-376` shows the farm-wide queue and capacity, but not the player's booked slot, queue position, ETA range or unload window. - still open
  - No slot calendar or booking dialog exists; `schedule_delivery` is only reachable as a specialist form in the tool list. - still open
  - `src/_astro/src/game/sale-estimate.ts:13-43` collapses the quote to base price, one haircut and net; moisture shrink, dockage, grade discount, handling, freight and drying never appear as separate lines, and no "dry first" comparison is offered. - still open
  - `src/_astro/src/components/game/grain-sale-wizard.tsx:71-87` labels the ticket an estimate, which is honest, but the rows are too few to teach why the net is lower than the gross. - still open
  - `src/_astro/src/components/game/market-depth.tsx:397-457` itemizes a preview when the engine returns settlement details, yet it has no ticket id, paid stamp or replay guard, and `market-desk.tsx:809-821` reduces a record to quantity times price. - still open
  - `src/_elysia/app/src/protocol.ts:711-731` types standing as id, score, band and multiplier only; the elevator row cannot explain what moved the band or what would improve it. - still open
  - `src/_astro/src/components/game/market-depth.tsx:52-215` shows storage risk inside the quality detail, but a wet lot's rejection rule and drying gain are not visible on the row or in the wizard. - still open
  - `src/_astro/src/components/game/market-desk.tsx:686-735` stacks many engine slices (positions, auctions, culls, disposal, co-op patronage) as generic fact lists, so real elevator tasks compete with noise. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
