# Feed-mill receiving destination - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/logistics-01-feed-mill-receiver.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Book → Haul → Settle chain, an estimate ticket and an elevator queue readout exist in the Settlement desk and haul wizard, but there is no per-buyer destination board, no truck card, no reroute when a receiver fills, and the feed mill is never distinguished from any other elevator.

## What the prompt asks for

- Each buyer as its own destination with its own receiving band, free capacity, distance and estimated net.
- A ranking by distance and net revenue that skips a full receiver instead of stranding a truck.
- Booking that reserves capacity once, with stale bookings shown as expired and released.
- A settlement ticket a player can read: gross, freight, deductions, net, and a posted-to-cash mark.
- A visible queue: which truck, where it is, how long it waits, and what it waits for.
- A full receiver handled as a one-click reroute with the extra distance and net difference named.
- Truck, booking and ticket cards plus an honest empty state when no truck is available.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer as a destination with receiving band and free capacity | no | partial | partial | `market-depth.tsx:337-375` lists shared elevator slots only; `get_elevator_matrix` returns `receivingDestinations` but only as tool output (`src/farmbench/tools/registry/logistics.ts:904-940`) |
| Rank by distance and net revenue, skip a full receiver | no | partial | partial | `market-depth.tsx:286-326` ranks buyers by standing multiplier, not distance; `destinations` ranking exists only in the matrix payload (`logistics.ts:925-940`) |
| Stale booking cannot reserve capacity twice | no | partial | partial | booking rows are read from generic records (`settlement-desk.tsx:362-456`); no expiry or release state is shown anywhere |
| Readable settlement ticket (gross, freight, deductions, net) | partial | yes | partial | pre-book estimate has only quantity, net quote, gross and handling (`haul-settle-wizard.tsx:97-105`, `haul-plan.ts:35-74`); form preview renders itemized tickets and a math check (`action-dialog.tsx:265-300`) |
| Queue visible: truck, place, wait, reason | no | partial | no | `haul-settle-wizard.tsx:121-126` shows queue days and booked/capacity; `market-depth.tsx:337-375` shows six slots; no truck identity |
| Truck card with status, position, ETA | no | no | no | no component or projection carries truck state |
| Booking card with cancel | no | no | no | no cancel-booking tool; `cancel_work_order` is the only cancel path (`logistics.ts:647`, `logistics.ts:1021`) |
| Full receiver becomes a reroute, not a rejection | no | no | no | `SLOT_FULL` returns `nextAvailableDay` in tool data (`logistics.ts:1358-1386`) but no UI consumes it |
| Empty state for no truck or no lot | no | partial | n/a | `haul-settle-wizard.tsx:136-139` covers no saleable lots only |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **No destination board.** The richest receiver data lives in the `get_elevator_matrix` payload (`logistics.ts:904-940`): per-buyer `netRevenueCents`, `transportCostCents`, `queueWaitHours`, `remainingCapacityBu`, `acceptedTodayBu` and `deferredBu`. The frontend renders the tool only as a generic form plus an inbox receipt (`action-catalog.ts:763-768`), so none of it becomes a row the player can compare.
- **The feed mill is anonymous.** `CANONICAL_DELIVERY_DEST` and `HAUL_DISTANCE_KM` give it its own 24 km leg and 6,000 bu/day band (`logistics.ts:120-126`, `logistics.ts:198-206`), but the buyer board identifies buyers only by `counterpartyId` with a standing band (`market-depth.tsx:272-282`) and slots show `slot.elevatorId` (`market-depth.tsx:349-354`).
- **The estimate ignores the destination.** `haulEstimate` multiplies the lot's own quote by quantity (`haul-plan.ts:41-46`); choosing a different buyer in the matrix does not change the ticket in the wizard.
- **Booking identity is muddled.** `deliveryBookings` matches anything whose kind contains `elevator|slot|scheduled|delivery` (`integrity-plan.ts:293-327`), so shared competitor slots can appear as the player's bookings, while the actual delivery lives in `state.scheduled` and is not listed. A slot with no status maps to `unknown`, and the wizard then falls through to the settle action (`haul-settle-wizard.tsx:54-59`).
- **No queue story.** `ElevatorView` carries `queueDays`, `bookedUnits`, `capacityUnits` and slots with `availableUnits` (`src/_elysia/app/src/protocol.ts:729-746`), but the wizard shows one aggregate line and the desk shows no truck, no position, no ETA, no reason for the wait.
- **The ticket is split across surfaces.** Pre-book estimate (wizard), itemized settlement (action dialog), and ticket-versus-posted reconciliation (`settlement-desk.tsx:518-569`) are three different receipts with different vocabularies. The "posted to cash" badge exists only as the reconciliation badge, not on the ticket.
- **No inbox card for a near-full receiver.** Manure and market alerts exist, but no alert fires on receiving capacity; the only market suggestion is a price event (`suggestions.ts:260-274`).

## Proposed UX

- **Destination board** in the Settlement desk (`settlement-desk.tsx`, Tickets tab) and the first step of the haul wizard: a caption table with one row per real receiver. Columns: buyer (with a short icon hint), commodity accepted, capacity bar with `"2,100 / 6,000 bu free"` text, distance in miles, estimated net with an `estimate` chip, and a status chip `Open / Nearly full / Full today / Closed`.
- **The feed mill is pinned** as the first row with a small mill glyph and the label "Feed mill - 24 km", because it is the tutorial receiver. Other rows sort by the chosen rank.
- **Rank control:** a two-state toggle `Best net` / `Closest`, with the reason line on the top row ("closest with room", "best net after freight"). The reason is text, never colour alone.
- **Book:** each row has `Book` opening a small inline form (date from the next open slot, bushels pre-filled from the selected lot). On success the row shows `Reserved - 800 bu on day 14` and the capacity bar reserves that amount immediately.
- **Truck card** beside the board: driver, load in bu, status chip `Idle / Queued / Weighing / Unloading`, queue position, ETA, and the booking it serves. `Send` is enabled only with a booking and a truck.
- **Booking card:** receiver, date, load, status `Reserved / Delivered / Expired`, and `Cancel`. Cancelling releases capacity with a plain confirmation and no charge.
- **Reroute card:** when the chosen receiver is full, replace the error with "The feed mill is full today. Riverbottom elevator has room and is 12 mi further; net is $184 lower." with `Reroute` and `Keep waiting`.
- **Ticket card:** buyer, commodity, bushels, moisture, gross, freight, drying or handling, net, and a `Posted to cash` badge linked to the ledger line. Each line has a one-phrase explanation on demand (`settlement-preview.ts:312-355` already owns this copy).
- **Empty states:** "No truck available. Hire a logistics driver or wait for the current haul." and "No grain ready to haul. Harvest a field first."

Primary flow: 1) grain is ready and a truck is idle → 2) the haul card's `Destinations` opens the board → 3) the top row explains why it is first → 4) `Book` reserves the slot and the bar drops → 5) `Send` moves the truck card to Queued → 6) on delivery the ticket lands and cash posts → 7) if the receiver filled, the reroute card offers the alternative with its net difference.

## Data and server needs

- Extend the existing `SalesDeskView.elevator` slice (`protocol.ts:729-746`, `801`) with one row per receiving destination: display name, commodity, distance, per-destination net estimate and status; the slots and aggregate queue are already projected, the destination rows are not.
- Add a per-destination projection built from `receivingDestinationCapacities` (`logistics.ts:177-192`) so the board and the booking gate read one number.
- Project delivery bookings from `state.scheduled` with `status`, `dueDay`, `bushels`, `receiverId` and `expiresDay`; stop inferring them from shared slot records (`integrity-plan.ts:293-327`).
- Add an engine `cancel_delivery` path (release slot reservation, no charge) before the wizard can offer Cancel.
- Carry the `SLOT_FULL` payload (`nextAvailableDay`, `booked`, `npcBookedBu`, `capacityBu`) into the reroute card instead of dropping it in the tool result.
- Emit a receiving-capacity alert (80% of the day's band) so the inbox can warn before a truck is dispatched.

## Accessibility

- Capacity bars always carry a bu number and a word (`Open`, `Nearly full`, `Full`); the bar is `MetricGauge`-style with `aria-valuetext` (`game-ui.tsx:76-82`), never colour alone.
- The board is a real table with a caption, column headers and row buttons; the pinned feed-mill row is not a visual-only distinction (row label text, not just bold).
- Truck status changes announce politely (`aria-live="polite"`), not as focus-stealing alerts; the reroute card receives focus only when the player asked for it.
- Distances and money use tabular figures with units (`mi`, `$`, `bu`); estimates are marked `est.` in text.
- Reduced motion stops the truck lane animation and keeps the status text change and the static route line.

## Player mental model and learnability

- **Prerequisites:** the student knows grain is harvested into a lot and moved by truck, and that a buyer pays for a load.
- **Likely misconception:** any truck can go anywhere. The board shows each buyer's free capacity in bu and a Full chip, so a receiver visibly can say no.
- **First success:** book the pinned feed mill for one truck, send it, and read a ticket with gross, freight and net.
- **Teaching order:** the waiting truck, the destination board, the ranking reason, booking, delivery, the ticket, then the reroute.
- **Safe practice:** a cancelled booking releases capacity with no charge, and a failed delivery keeps the load on the truck.

## Usability risks

- **Booking a receiver that fills before arrival** - prevention: the booking reserves against that receiver and the status chip updates live; recovery: the reroute card names an alternative with extra distance and net difference.
- **Double-reserving with a stale booking** - prevention: expired bookings read `Expired` and release their slot; recovery: `Book again` starts from current free capacity.
- **Reading the estimate as the ticket** - prevention: the board's net is marked `estimate` and the settled ticket is a different, itemized card; recovery: the ticket explains each deduction line.
- **Sending an already-assigned truck** - prevention: the truck card shows its active booking; recovery: the error links to that booking.

## Emotional experience and pacing

- **Before:** the small pressure of grain ready and a truck idle.
- **During:** focused comparison on the board - who has room, who is close, who pays best.
- **After:** the calm of a clean route and a printed ticket.
- **Peak and ending:** the reroute that saves the load when the feed mill fills is the peak; the settlement ticket is the ending.

## Juice and feedback moments

- **Destination ranked** (level 1): the chosen row lifts with its reason line; reduced motion: the reason appears as text; sound: none.
- **Truck departs** (level 2): the truck tile travels the lane and the status moves Idle to En route; reduced motion: status text with a static route line; sound: engine hum, opt-in.
- **Ticket posted** (level 2): the net counts up once and the capacity bar drops; reduced motion: final figures with a highlight; sound: none.
- **Receiver full** (level 1): the row reads "Full today - 0 bu free" with a reroute button, not an error tone; reduced motion: same; sound: none.

## Open questions

- Does ranking by net revenue hide the value of a closer but cheaper receiver, and should the player be able to re-rank by distance?
- How many alternative buyers are needed before the reroute card feels like a choice rather than a consolation?
- Is the pinned feed mill row helpful for a first load and clutter by the fifth?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can route a truck to a receiver with room without reading JSON or a tool name.
- [ ] Each buyer's free capacity is visible and matches what the delivery enforces.
- [ ] A full receiver is skipped or rerouted, never silently rejected.
- [ ] A stale booking cannot reserve the same capacity twice.
- [ ] The settlement ticket is readable and appears in the inbox and ledger.
- [ ] Freight and proceeds post once and NAV counts the lot once.

## Core dependencies (out of scope)

- Exact receiving bands per buyer, competitor occupancy and the ranking formula are engine/catalog truth.
- Freight rates, drying charges and settlement math are server-side.
- The canonical destination key that stops bookings splitting across aliases is engine plumbing; the UI only needs one honest row per real receiver.
- Cancelling a delivery has no engine path today; the UI cannot offer a release it cannot perform.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - destination board
- **Still open** (this report's own Gaps):
  - **No destination board.** The richest receiver data lives in the `get_elevator_matrix` payload (`logistics.ts:904-940`): per-buyer `netRevenueCents`, `transportCostCents`, `queueWaitHours`, `remainingCapacityBu`, `acceptedTodayBu` and `deferredBu`. The frontend renders the tool only as a generic form plus an inbox receipt (`action-catalog.ts:763-768`), so none of it becomes a row the player can compare. - _likely addressed - verify_ (wave: "destination board")
  - **The feed mill is anonymous.** `CANONICAL_DELIVERY_DEST` and `HAUL_DISTANCE_KM` give it its own 24 km leg and 6,000 bu/day band (`logistics.ts:120-126`, `logistics.ts:198-206`), but the buyer board identifies buyers only by `counterpartyId` with a standing band (`market-depth.tsx:272-282`) and slots show `slot.elevatorId` (`market-depth.tsx:349-354`). - still open
  - **The estimate ignores the destination.** `haulEstimate` multiplies the lot's own quote by quantity (`haul-plan.ts:41-46`); choosing a different buyer in the matrix does not change the ticket in the wizard. - still open
  - **Booking identity is muddled.** `deliveryBookings` matches anything whose kind contains `elevator|slot|scheduled|delivery` (`integrity-plan.ts:293-327`), so shared competitor slots can appear as the player's bookings, while the actual delivery lives in `state.scheduled` and is not listed. A slot with no status maps to `unknown`, and the wizard then falls through to the settle action (`haul-settle-wizard.tsx:54-59`). - still open
  - **No queue story.** `ElevatorView` carries `queueDays`, `bookedUnits`, `capacityUnits` and slots with `availableUnits` (`src/_elysia/app/src/protocol.ts:729-746`), but the wizard shows one aggregate line and the desk shows no truck, no position, no ETA, no reason for the wait. - still open
  - **The ticket is split across surfaces.** Pre-book estimate (wizard), itemized settlement (action dialog), and ticket-versus-posted reconciliation (`settlement-desk.tsx:518-569`) are three different receipts with different vocabularies. The "posted to cash" badge exists only as the reconciliation badge, not on the ticket. - still open
  - **No inbox card for a near-full receiver.** Manure and market alerts exist, but no alert fires on receiving capacity; the only market suggestion is a price event (`suggestions.ts:260-274`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
