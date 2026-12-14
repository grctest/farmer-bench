# Grain trucks and hauling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/05-grain-trucks-and-hauling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Settlement desk has a real Book -> Haul -> Settle wizard with a priced ticket preview, a mixing warning and a delivery queue, but there is no load gate (payload, GVW, axle, CDL, spring frost), no truck tile with a booking, no delivery board, and no lot provenance card.

## What the prompt asks for

- Truck tiles for `grain_truck_25t` and `grain_truck_second` with condition, hours, service, fuel, trailer state, driver and current booking.
- A load-gate card showing payload against 25 short tons, GVW, per-axle weight, CDL, spring frost notice and a pass/refuse verdict with the over-limit number.
- A hauling planner: source lot (quantity, moisture, grade), destination (capacity, price basis), distance, expected fuel and time.
- A delivery board in three columns - booked, in transit, received - with a lot id per card and delays flagged.
- An elevator receipt with source lot, received lot `L-<order>-ELEV`, tonnes, moisture, grade, handling fee and net.
- A lot provenance card from field to source lot to received lot to buyer, with grade stamps.
- Split load, refuel, repair truck, clean trailer, wait for thaw and sell grain flows.
- Warnings for overweight, axle over limit, no booking, no CDL, grounded truck, low fuel, wet grain, contaminated trailer and full elevator capacity.
- Manual hauling and logistics groups with truck, lot and destination pickers.
- An AI cockpit job view with the haul call, source and received lot ids, handling fee and refused-load codes.
- Accessibility: keyboard path, icon-plus-text payload/axle/moisture/grade, unit toggles, reduced motion and plain-language tooltips.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guided haul loop | yes | yes | yes | `HaulSettleWizard` (`haul-settle-wizard.tsx:13-244`), opened from `settlement-desk.tsx:306-318` |
| Delivery board (booked / in transit / received) | partial | partial | partial | Delivery queue table in `settlement-desk.tsx:362-455`; booking list in `haul-settle-wizard.tsx:195-225`; no three-column board |
| Elevator receipt | partial | partial | partial | Estimate ticket `haulEstimate` (`haul-plan.ts:35-73`) in `haul-settle-wizard.tsx:100-105`; `Receipt` in `settlement-desk.tsx:510-517` |
| Source -> received lot link | no | no | no | No received-lot id in any view; `provenanceLotId` is one line in `lot-quality.ts:190-196` |
| Mixing warning | yes | yes | no | `mixingWarning` (`lot-quality.ts:246-249`) rendered at `haul-settle-wizard.tsx:110-112` |
| Truck tile with booking | no | no | no | `MachineRow` shows condition, Down and repair days only (`equipment-desk.tsx:233-274`); booking board is per machine (`equipment-desk.tsx:1145-1191`) |
| Payload / GVW / axle gate | no | no | no | `MachineView` has fuel and grain-tank fields but no payload or axle (`protocol.ts:1018-1053`); engine gate `crop-haul.ts:391-465` |
| CDL / driver qualification | no | no | no | No driver card or CDL check in `haul-settle-wizard.tsx` or `settlement-desk.tsx` |
| Spring frost restriction | no | no | no | `springFrostRestrictionsActive` (`calibrated-livestock.ts:568`) re-exported at `machinery.ts:8`; no frontend reader |
| Wet-holding clock in transit | partial | partial | no | Shown on storage lots (`storage-desk.tsx:376-447`); absent from the delivery queue |
| Contaminated trailer warning | no | partial | no | `clean_implement` tool (`machinery-logistics.ts:433`); trailer-bed carryover is engine-only (`crop-haul.ts:28-56`) |
| Split load | no | no | no | Only a free quantity input (`haul-settle-wizard.tsx:176-189`); no per-truck split |
| Refuel / repair / service | partial | yes | partial | Workshop groups (`equipment-desk.tsx:1266-1330`); `MachineCareWizard` (`machine-care-wizard.tsx:12-163`) |
| Sell grain | yes | yes | partial | `GrainSaleWizard` (`grain-sale-wizard.tsx:13-173`) from `market-desk.tsx:672-682` |
| Refusal codes in plain language | partial | partial | partial | `OutcomeBanner` + `explainCode` (`outcome-banner.tsx:180-190`); details are raw key/value (`journal-panel.tsx:203-222`) |

## Gaps

- `haul-settle-wizard.tsx` is a two-step lot/delivery launcher. It never shows payload, GVW, axle weights, CDL or spring frost, even though the engine's `haulLoadGate` refuses all of them (`crop-haul.ts:391-465`).
- `MachineView` (`protocol.ts:1018-1053`) projects fuel, grain tank and odometer but not `payload_tons`, axle count or trailer-bed state, so no truck tile can be built from the current wire contract even though the catalog carries `payload_tons` (`equipment.json:250-280`).
- `settlement-desk.tsx:362-455` is a table of bookings, not a board: there is no per-truck slot, no in-transit card and no wet-holding clock on a delayed load.
- The haul estimate (`haul-plan.ts:35-73`) prices quantity x net quote minus handling; it does not show distance, freight (`ElevatorView.freightCentsPerKm`, `protocol.ts:738-746`), fuel burn (`fuel_l_per_km` 0.35 in the catalog) or the drying dock as a line.
- The elevator queue is one line in the wizard (`haul-settle-wizard.tsx:121-126`); `queueCostCentsPerHour` and the booked slot list are not shown anywhere.
- No trailer-clean step in the guided flow: `clean_implement` is only reachable through the All tools dialog, and the engine's `clean_trailer_bed` enabling tool (`crop-haul.ts:40`) has no guided entry.
- No provenance card: `harvest-attribution.ts:104-164` links lots to fields, but the field -> source lot -> received lot -> buyer chain is never assembled.
- A truck breakdown does not visibly pause a combine: there is no harvest dashboard and no cross-desk binding between the truck and the field.
- Delivery bookings are readable (`deliveryBookings`, `integrity-plan.ts:303-329`) but are not tied to a truck id in the UI, so double-booking cannot be seen or refused in the frontend.

## Proposed UX

- **Truck tile** on the Equipment desk: condition, hours, service chip, fuel bar with litres and range, trailer state ("Clean" / "Last carried corn"), driver and one booking chip. A down truck shows the booking it blocks.
- **Hauling planner** opened from Settlement, four steps: Source -> Destination -> Load gate -> Review.
  1. Source lot cards with tonnes, moisture, grade and wet-holding hours.
  2. Destination picker with elevator capacity, booked slot, handling rate and freight per km.
  3. Load gate: a horizontal bar of tonnes against 25 short tons, per-axle bars against the seasonal limit, CDL check, frost notice, and a plain verdict ("Legal load: 23.4 of 25 short tons") or ("Refused: 2.1 short tons over the limit").
  4. Review: tonnes, distance, estimated fuel, expected receipt grade, handling fee and net, every projection labelled.
- **Delivery board** replacing the table: Booked / In transit / Received columns, one card per load with truck id, lot id, due day and a delay flag that expands to the wet-holding clock.
- **Elevator receipt**: source lot, received lot `L-<order>-ELEV`, tonnes, moisture, grade, handling fee and net, each line with a one-line explanation, plus "View provenance".
- **Provenance card**: a vertical chain with grade stamps at each hop and the buyer at the end.
- **Split-load dialog** from the load-gate refusal: two rows (truck 1, truck 2) with live totals and each truck's remaining payload.
- **Refusal recovery block** that keeps the load and destination selected and offers the next valid action as buttons: Split, Book, Clean trailer, Repair, Use second truck, Wait for thaw.

## Data and server needs

- Project `payload_tons`, axle count, trailer-bed last product and cleanout day into `MachineView` or a new `TruckDetailView`; the catalog already carries `payload_tons` and `fuel_l_per_km`.
- Surface the `haulLoadGate` verdict as a preview: code, capacity in bu and short tons, load, per-axle figure and the spring limit. Today only the final tool refusal carries it.
- Add `receivedLotId`, `handlingFeeCents`, `freightCents` and `distanceKm` to the delivery booking projection; `SalesDeskView` (`protocol.ts:797-831`) has no typed provenance today.
- Expose `ElevatorView.slots` (`protocol.ts:729-746`) per truck in the planner, not just aggregate queue days.
- Add wet-holding and storage risk to each in-transit booking in the projection, not only on storage lots.
- Add truck, lot and destination pickers to `entity-choices.ts` so Manual mode can bind them without free-typed ids.

## Accessibility

- Keyboard path: Settlement -> Guided haul & settle -> lot -> destination -> load gate -> review -> confirm -> receipt.
- Payload, axle, moisture and grade are icon plus text plus number; the over-limit verdict is a sentence, not a red bar alone.
- Tonnes, short tons, bushels, km or miles and litres or gallons with toggles; tabular figures in every table.
- Reduced motion: the delivery board moves cards in place; no truck animation is required to read a status change.
- Tooltips for GVW, axle limit, spring frost, wet holding, trailer carryover and provenance.
- The load gate announces its refusal through `role="alert"` and focus moves to the next valid action.

## Player mental model and learnability

- **Prerequisites:** grain must move from bin to buyer; trucks have weight limits; a receipt records what was delivered.
- **Likely misconception:** "more grain per trip is always better." The load gate must show the limit and what an overload does - refusal, axle wear, safety - not just a red number.
- **First success:** a legal full load delivered with a receipt matching the source lot.
- **Teaching order:** load limits -> booking -> receipt and provenance -> shared slots -> wet holding -> contamination -> repair.
- **Safe practice:** practice mode; loads are checked before dispatch; splitting is free to try and can be undone before confirm.

## Usability risks

- **A student overloads because the truck looks empty enough** - prevention: the load gate shows tonnes versus limit and per-axle weight before commit; recovery: split the load with the live totals.
- **A truck is double-booked** - prevention: the board shows one slot per truck and refuses a second bind; recovery: the refusal names the existing booking and offers the second truck.
- **A wet lot is blended into a dry receipt** - prevention: the receipt shows source moisture per lot and the destination's acceptance; recovery: dry first or accept the dockage shown as a line.
- **A delayed load is believed fine because it will arrive** - prevention: the in-transit card carries the wet-holding clock and heating risk; recovery: divert to a dryer or a buyer that dries.

## Emotional experience and pacing

- **Before:** the pressure of a harvest moving faster than the trucks, with one bin full and the combine still going.
- **During:** a satisfying rhythm when the loop is tight; a real knot of tension when a truck is down and the queue grows.
- **After:** relief at a clean receipt; a careful, quiet check when one is docked.
- **Peak and ending:** the peak is both trucks cycling without stalling the combine; the ending is the year's receipts and the buyer relationship. Remove boredom: the loop should be three short decisions, not a wait for a queue timer.

## Juice and feedback moments

- **Load received** (level 2): the receipt slides in and the source and received lot ids link with a brief highlight; reduced motion: final receipt; sound: a soft scale tick, opt-in.
- **Truck grounded** (level 2): the truck tile holds a down badge and the combine pause chip appears; reduced motion: static badge; sound: one low note, opt-in.
- **Both trucks cycling** (level 3): the board shows a clean loop with no delay flags; reduced motion: static loop; sound: none, a quiet rhythm.

## Open questions

- Should the player ever drive the truck in real time, or is hauling always an order?
- How strict should spring frost and axle limits be for a student difficulty?
- Should buyer standing be a visible number or a set of attitudes?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An over-limit load is refused before dispatch with the limit and the load shown.
- [ ] Double-booking the same truck slot is refused with the existing booking named.
- [ ] The elevator receipt links the source lot to the received lot and posts the handling fee once.
- [ ] Wet holding and contamination follow the lot into every buyer.
- [ ] One truck's breakdown visibly pauses the combine.

## Core dependencies (out of scope)

- Payload gates, axle limits, wet holding, spoilage and elevator settlement are engine models (`crop-haul.ts:391-465`, `elevator.ts:29-90`); the UI displays them.
- Truck capacity, fuel burn, receipts and lot provenance are engine/catalog truth (`equipment.json:250-280`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `haul-settle-wizard.tsx` is a two-step lot/delivery launcher. It never shows payload, GVW, axle weights, CDL or spring frost, even though the engine's `haulLoadGate` refuses all of them (`crop-haul.ts:391-465`).
  - `MachineView` (`protocol.ts:1018-1053`) projects fuel, grain tank and odometer but not `payload_tons`, axle count or trailer-bed state, so no truck tile can be built from the current wire contract even though the catalog carries `payload_tons` (`equipment.json:250-280`).
  - `settlement-desk.tsx:362-455` is a table of bookings, not a board: there is no per-truck slot, no in-transit card and no wet-holding clock on a delayed load.
  - The haul estimate (`haul-plan.ts:35-73`) prices quantity x net quote minus handling; it does not show distance, freight (`ElevatorView.freightCentsPerKm`, `protocol.ts:738-746`), fuel burn (`fuel_l_per_km` 0.35 in the catalog) or the drying dock as a line.
  - The elevator queue is one line in the wizard (`haul-settle-wizard.tsx:121-126`); `queueCostCentsPerHour` and the booked slot list are not shown anywhere.
  - No trailer-clean step in the guided flow: `clean_implement` is only reachable through the All tools dialog, and the engine's `clean_trailer_bed` enabling tool (`crop-haul.ts:40`) has no guided entry.
  - No provenance card: `harvest-attribution.ts:104-164` links lots to fields, but the field -> source lot -> received lot -> buyer chain is never assembled.
  - A truck breakdown does not visibly pause a combine: there is no harvest dashboard and no cross-desk binding between the truck and the field.
  - Delivery bookings are readable (`deliveryBookings`, `integrity-plan.ts:303-329`) but are not tied to a truck id in the UI, so double-booking cannot be seen or refused in the frontend.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
