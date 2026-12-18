# Grain trucks and hauling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/05-grain-trucks-and-hauling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Settlement still runs a real Book -> Haul -> Settle chain with a priced ticket preview, a mixing warning and a receiving board, and the haul wizard now has a quantity field and embeds the destination board, but the truck itself is only a fleet row, the load gate (payload, GVW, axle, CDL, frost) is invisible until the engine refuses, and there is no delivery board, received-lot receipt or provenance card.

## Since the last report

Previous findings re-checked statically against the current tree; no tests were run this pass.

- **Fixed** - "the hauling dialog has no `Quantity to deliver` field" from the previous pass's test evidence. The delivery step now has a numeric quantity input labelled `Quantity to deliver` (min 0, the lot's unit beside it, defaulting to the lot's quantity) at `haul-settle-wizard.tsx:201-214`.
- **Partly fixed** - the bounded-load criterion: the quantity input exists (`haul-settle-wizard.tsx:201-214`), but tonnes, fuel litres and distance are not inputs, the quantity has only `min={0}` and no legal-payload default, and no axle or frost margin is shown.
- **Partly fixed** - the destination story: the haul wizard's first step now embeds `DestinationBoard` with the selected lot and a rank handler (`haul-settle-wizard.tsx:188-193`), and the board's receiver heading is a catalog name rather than an id (`destination-board.tsx:108`, `:154`). Slot rows still lead with the raw `slotId` (`:38`), and it is still a read-only board, not a picker that binds the destination.
- **Partly fixed** - the estimate: the wizard now shows elevator queue days and booked units (`haul-settle-wizard.tsx:140-145`) and the board shows idle cost per hour (`destination-board.tsx:132-136`). Distance, freight and fuel burn are still absent; `ElevatorView.freightCentsPerKm` (`protocol.ts:1302`) is copied into the board view (`haul-plan.ts:209`) and never rendered.
- **Partly fixed** - the receipt: the shared receipt stage now extracts settled moisture/bushel/quantity-shaped lines from tool details (`action-dialog.tsx:985-1006`, `settlement-preview.ts:37-50`) and offers "Do another" (`action-dialog.tsx:1127-1131`). `SettlementReceiptView` still has no received lot id or handling fee (`protocol.ts:1457-1464`).
- **Remains** - no load gate or haul deal block in the wizard (`haul-settle-wizard.tsx:16-268`); no payload on `MachineView` (`protocol.ts:3449-3504`); no per-truck slot or in-transit card (`settlement-desk.tsx:417-511`); no wet-holding clock in transit (`protocol.ts:1187-1188`); no trailer-clean step (`action-catalog.ts` has no entry); no truck-to-combine pause; bookings not truck-bound (`integrity-plan.ts:306-330`); no CDL or driver card (`action-fields.ts:180`).
- **Remains** - the previous pass's raw-tool-name failure: `DestinationBoard` prints `get_elevator_matrix` in its basis line (`destination-board.tsx:184`) and in two not-published reasons (`haul-plan.ts:135`, `:140`).
- **Remains** - the previous pass's axe failure (`scrollable-region-focusable`) is not re-tested; the virtualized receiving list (`destination-board.tsx:155-167`) is the likely source.
- **Newly found** - `haul_load` is a curated action with four required inputs (`action-catalog.ts:727-731`, `action-fields.ts:719-724`) but no payload, axle or frost preview, so the engine gate only speaks after dispatch.
- **Newly found** - the alert row renders the raw enabling tool (`components/common/game-ui.tsx:103-115`), the same leak the probe saw as `get_elevator_slots`.

## What the prompt asks for

- Truck tiles for `grain_truck_25t` and `grain_truck_second`: condition, hours, service, fuel, trailer state, driver and current booking.
- A load-gate card: payload against 25 short tons, GVW, per-axle weight, CDL check, spring frost notice, and a plain pass/refuse verdict with the over-limit number.
- A hauling planner: source lot (tonnes, moisture, grade), destination (capacity, price basis), distance, expected fuel and time.
- A delivery board in three columns - booked, in transit, received - with a lot id on each card and delays flagged.
- An elevator receipt: source lot, received lot `L-<order>-ELEV`, tonnes, moisture, grade, handling fee and net.
- A lot provenance card from field to source lot to received lot to buyer, with a grade stamp at each hop.
- Split load across both trucks, refuel, repair, clean trailer, wait for thaw and sell grain flows.
- Warnings for overweight, axle over limit, no booking, no CDL, grounded truck, low fuel, wet grain, contaminated trailer and full elevator capacity.
- Manual truck, lot and destination pickers.
- An AI cockpit job view with the haul call, source and received lot ids, handling fee and refused-load codes.
- Accessibility: keyboard path, icon-plus-text payload/axle/moisture/grade, unit toggles, reduced motion, plain-language tooltips, 360 px fit and an axe-clean planner.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guided haul loop (Book -> Haul -> Settle) | yes | yes | partial | `HaulSettleWizard` `haul-settle-wizard.tsx:16-268`, opened from `settlement-desk.tsx:353-366`; stage words `haul-plan.ts:7-25` |
| Truck tile with condition, fuel and booking | partial | partial | no | `MachineRow` shows condition, Down and repair days only `equipment-desk.tsx:247-290`; fuel list `:981-1009`; booking board `:1854-1895` |
| Load gate: payload, GVW, axle, CDL, frost | no | no | no | Engine `haulLoadGate` `crop-haul.ts:387-455`, called at `logistics.ts:709` and `:1127`; spring-frost axle gates `scheduler/index.ts:458-470`, `registry-work-order-activation.ts:584-603`; `MachineView` projects no payload `protocol.ts:3449-3504` |
| Hauling planner with distance, fuel and time | partial | partial | no | Estimate rows are quantity x net quote minus handling `haul-plan.ts:37-76`, shown at `haul-settle-wizard.tsx:114-148`; freight published `protocol.ts:1302`, read at `haul-plan.ts:209`, never rendered |
| Destination board with capacity and slots | yes | yes | no | `DestinationBoard` `destination-board.tsx:89-196` from `destinationBoard` `haul-plan.ts:154-214`; slot rows `protocol.ts:1272-1283` |
| Delivery board booked / in transit / received | partial | partial | partial | Delivery queue table `settlement-desk.tsx:417-511`; booking list `haul-settle-wizard.tsx:215-251`; no per-truck slot or in-transit card |
| Wet-holding clock while in transit | no | no | no | Wet hours only on storage lots `storage-desk.tsx:811-885` and `SaleableLotView.wetHoldingHours` `protocol.ts:1187-1188` |
| Elevator receipt and source -> received lot link | partial | partial | partial | Estimate ticket `haul-settle-wizard.tsx:119-123`; receipt board `market-depth.tsx:856-926` with `SettlementReceiptView` `protocol.ts:1457-1464`; received lot minted `logistics.ts:1436`, not shown |
| Lot provenance card | no | no | no | One provenance line in the lot quality rows `lot-quality.ts:192-195` from `SaleableLotView.provenanceLotId` `protocol.ts:1193` |
| Mixing / contamination warning | yes | yes | no | `mixingWarning` `lot-quality.ts:264-266` rendered at `haul-settle-wizard.tsx:129-131` |
| Refusal in plain language with a next step | partial | partial | partial | `OutcomeBanner` + `explainCode` `outcome-banner.tsx:553-560`; `NOT_AT_ELEVATOR` and `ELEVATOR_REJECTED` copy `language.ts:225`, `:303` |
| Split load across trucks | no | no | no | One free quantity input `haul-settle-wizard.tsx:201-214`; no truck rows or remaining payload |
| Refuel and repair | partial | yes | partial | Fuel card with reserve and held orders `equipment-desk.tsx:814-1070`; `MachineCareWizard` `machine-care-wizard.tsx:13-164` |
| Sell grain | yes | yes | partial | `GrainSaleWizard` `grain-sale-wizard.tsx:42-294` with the estimate ladder `:133-161` |
| Manual truck / lot / destination pickers | no | partial | no | `DestinationBoard` is read-only; `entity-choices.ts` offers fields, herds and housing only `entity-choices.ts:39`, `:112`, `:162` |

## Gaps

- `haul-settle-wizard.tsx` is a two-step lot/delivery launcher. It never shows payload, GVW, axle weights, CDL or spring frost, although the engine gate refuses all of them (`crop-haul.ts:387-455`).
- `MachineView` (`protocol.ts:3449-3504`) projects fuel, grain tank and odometer but no payload, axle count or trailer-bed state, so no truck tile can be built from the wire contract even though `DealerMachineView` already carries `payloadTons` (`protocol.ts:3382`) and the catalog carries `payload_tons` (`equipment.json:263`, `:290`).
- The haul estimate (`haul-plan.ts:37-76`) prices quantity x net quote minus handling. It never shows distance, freight (`protocol.ts:1302`), fuel burn (0.35 L/km, `equipment.json:261`) or queue idle cost in the ticket.
- `settlement-desk.tsx:417-511` is a booking table, not a board: no per-truck slot, no in-transit card, no wet-holding clock on a delayed load.
- The received lot id exists in the engine (`logistics.ts:1436` matches `L-...-ELEV`) but no view shows it, so the source -> received link and the once-only handling fee cannot be verified by the player.
- No trailer-clean step in the guided flow: `clean_trailer_bed` is the engine's enabling tool and has no curated entry in `action-catalog.ts`.
- A truck breakdown does not visibly pause a combine: the double-booking code exists engine-side (`scheduler/capacity.ts:259`, `:278-290`) but there is no harvest dashboard and no cross-desk binding between the truck and the field order.
- Delivery bookings are readable (`deliveryBookings`, `integrity-plan.ts:306-330`) but carry no truck id, so a double-booking can be neither seen nor refused in the frontend.
- No CDL or driver card anywhere; CDL exists only as a certification option (`action-fields.ts:180`) and an engine gate (`scheduler/index.ts:290`, `:381`; 150-mile farm exemption `task-assignments.ts:209-210`).
- The destination board's rank button is a good pattern, but it opens a tool whose name is printed raw beside it (`destination-board.tsx:169-185`).

## Proposed UX

- **Truck tile** on the Equipment desk beside the fuel card: one row per truck with a condition gauge, hours and service chip, fuel litres and range, trailer state ("Clean" / "Last carried corn"), driver and one booking chip. A grounded truck shows the booking it blocks.
- **Hauling planner** opened from Settlement, four steps: Source -> Destination -> Load gate -> Review.
  1. Source lot cards with tonnes, moisture, grade and wet-holding hours.
  2. Destination picker reusing the destination board rows, with slot day, free bushels, handling rate, freight per km and queue days.
  3. Load gate: a horizontal bar of tonnes against 25 short tons, per-axle bars against the seasonal limit, CDL check and frost notice, ending in a sentence verdict ("Legal load: 23.4 of 25 short tons") or ("Refused: 2.1 short tons over the limit").
  4. Review: tonnes, distance, estimated fuel, expected receipt grade, handling fee and net, each projection labelled and each unknown reading "not published".
- **Delivery board** replacing the table: Booked / In transit / Received columns, one card per load with truck name, lot label, due day, and a delay flag that expands to the wet-holding clock.
- **Elevator receipt** after settlement: source lot, received lot, tonnes, moisture, grade, handling fee and net, each line with a one-line explanation and a "View provenance" link.
- **Provenance card**: a vertical chain field -> source lot -> received lot -> buyer with the grade stamp at each hop and the settled price at the end.
- **Split-load dialog** from a load-gate refusal: two rows (truck 1, truck 2) with live totals and each truck's remaining payload, and a disabled row when a truck is grounded with the reason.
- **Refusal recovery block** that keeps the load and destination selected and offers the next valid action as buttons: Split, Book, Clean trailer, Repair, Use second truck, Wait for thaw.
- **Progressive disclosure**: the truck tile shows one booking chip; the board is one tab in Settlement; the receipt and provenance open from the delivered card, never all at once.

## Data and server needs

- Project `payload_tons`, axle count, trailer-bed last product and cleanout day into `MachineView` or a new `TruckDetailView`; the catalog already carries `payload_tons` and `fuel_l_per_km` (`equipment.json:261-263`, `:288-290`).
- Surface the `haulLoadGate` verdict as a preview (code, capacity in bushels and short tons, load, per-axle figure, spring limit). Today only the final tool refusal carries it (`crop-haul.ts:387-455`, `logistics.ts:709`, `:1127`).
- Add `receivedLotId`, `handlingFeeCents`, `freightCents`, `distanceKm` and the wet-holding clock to the delivery booking projection; `SettlementReceiptView` has only ticket, lot, year, day, net and work order (`protocol.ts:1457-1464`).
- Expose `ElevatorView.slots` per truck in the planner (`protocol.ts:1272-1303`) instead of aggregate queue days only, and render `freightCentsPerKm` and `queueCostCentsPerHour` in the ticket.
- Surface CDL and driver assignment from the crew projection, or state "not published" if the engine has no truck-driver binding.
- Add truck, lot and destination choices to `entity-choices.ts` so Manual mode binds them instead of free-typing ids.

## Accessibility

- Keyboard path: Settlement -> Guided haul & settle -> lot -> destination -> load gate -> review -> confirm -> receipt; Escape should close one wizard step and return focus to the opening button (the shared `ChoreWizard` behaviour was not verified this pass).
- Payload, axle, moisture and grade are icon plus text plus number; the over-limit verdict is a sentence, not a red bar alone.
- Tonnes, short tons, bushels, km or miles and litres or gallons with toggles; tabular figures in the board and the receipt.
- Reduced motion: the delivery board moves cards in place; no truck animation is required to read a status change.
- Tooltips for GVW, axle limit, spring frost, wet holding, trailer carryover and provenance from `glossary.ts`.
- The load gate announces its refusal with `role="alert"` and moves focus to the next valid action; the wizard and board fit 360 px with no horizontal overflow and Confirm is a 44 px target.
- The destination board's virtualized receiving list (`destination-board.tsx:155-167`) must keep its rows keyboard-reachable; the previous pass's axe note was `scrollable-region-focusable`, which this List is the likely source of.

## Player mental model and learnability

- **Prerequisites:** grain must move from bin to buyer; trucks have weight limits; a receipt records what was delivered.
- **Likely misconception:** "more grain per trip is always better." The load gate must show the limit and what an overload does - refusal, axle wear, safety - not just a red number.
- **First success:** a legal full load delivered with a receipt matching the source lot.
- **Teaching order:** load limits -> booking -> receipt and provenance -> shared slots -> wet holding -> contamination -> repair.
- **Safe practice:** practice mode; loads are checked before dispatch; splitting is free to try and undoable before confirm.

## Usability risks

- **A student overloads because the truck looks empty enough** - prevention: the load gate shows tonnes versus limit and per-axle weight before commit; recovery: split the load with live totals.
- **A truck is double-booked** - prevention: the board shows one slot per truck and refuses a second bind; recovery: the refusal names the existing booking and offers the second truck.
- **A wet lot is blended into a dry receipt** - prevention: the receipt shows source moisture per lot and the destination's acceptance; recovery: dry first or accept the dockage shown as a line.
- **A delayed load is believed fine because it will arrive** - prevention: the in-transit card carries the wet-holding clock and heating risk; recovery: divert to a dryer or a buyer that dries.
- **The receipt grade estimate is read as settled** - prevention: the estimate is labelled until the receipt posts; recovery: the receipt shows the settled grade with its dockage lines and the difference explained.
- **A destination with no booked slot looks available** - prevention: unbooked elevators are disabled in text ("no slot today - book first") with the booking action beside them; recovery: book, then the same picker keeps the lot and truck selected.

## Emotional experience and pacing

- **Before:** the pressure of a harvest moving faster than the trucks, with one bin full and the combine still going.
- **During:** a satisfying rhythm when the loop is tight; a real knot of tension when a truck is down and the queue grows.
- **After:** relief at a clean receipt; a careful, quiet check when one is docked.
- **Peak and ending:** the peak is both trucks cycling without stalling the combine; the ending is the year's receipts and the buyer relationship. Remove boredom: the loop should be three short decisions, not a wait on a queue timer.

## Juice and feedback moments

- **Load received** (level 2): the receipt slides in and the source and received lot labels link with a brief highlight; reduced motion: final receipt; sound: a soft scale tick, opt-in.
- **Truck grounded** (level 2): the truck tile holds a down badge and the combine pause chip appears; reduced motion: static badge; sound: one low note, opt-in.
- **Both trucks cycling** (level 3): the board shows a clean loop with no delay flags; reduced motion: static loop; sound: none, a quiet rhythm.

## Open questions

- Should the player ever drive the truck in real time, or is hauling always an order?
- How strict should spring frost and axle limits be for a student difficulty?
- Should buyer standing be a visible number or a set of attitudes a player reads from behaviour?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An over-limit load is refused before dispatch with the limit and the load shown.
- [ ] Double-booking the same truck slot is refused with the existing booking named.
- [ ] The elevator receipt links the source lot to the received lot and posts the handling fee once.
- [ ] Wet holding and contamination follow the lot into every buyer.
- [ ] One truck's breakdown visibly pauses the combine.
- [ ] No raw lot id, tool name or JSON appears on a player surface; source and received lot ids show only where they disambiguate, with a human label beside them.
- [ ] Load tonnes, fuel litres and distance are bounded, unit-labelled and defaulted to the legal payload; an unpublished value reads "not published", not 0.
- [ ] The load dialog shows the deal (tonnes, fuel, round cost, cash before -> after, axle margin) before Confirm and ends in a receipt with "Do another".
- [ ] The hauling planner is 360 px overflow-free and axe serious/critical clean, with the refusal verdict named in words.

## Core dependencies (out of scope)

- Payload gates, axle limits, wet holding, spoilage and elevator settlement are engine models (`crop-haul.ts:387-455`); the UI displays them.
- Truck capacity, fuel burn, receipts and lot provenance are engine/catalog truth (`equipment.json:250-302`, `logistics.ts:1436`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
