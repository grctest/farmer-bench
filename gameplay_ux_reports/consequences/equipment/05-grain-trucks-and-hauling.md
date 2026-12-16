# Grain trucks and hauling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/05-grain-trucks-and-hauling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Settlement runs a real Book -> Haul -> Settle chain with a priced ticket preview, a mixing warning and a receiving board, but the truck itself is only a fleet row, the load gate (payload, GVW, axle, CDL, frost) is invisible until the engine refuses, and there is no delivery board, received-lot receipt or provenance card.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/05-grain-trucks-and-hauling.e2e.ts` · 8 expected · 4 unexpected · 0 flaky · 174 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| An over-limit load is refused before dispatch with the limit and the load shown | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Quantity to deliver') · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--c9ea0-e-limit-and-the-load-shown-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--c9ea0-e-limit-and-the-load-shown-/error-context.md) |
| Double-booking the same truck slot is refused with the existing booking named | gap holds | gap: delivery bookings are readable but not tied to a truck id, so a double booking can neither be seen nor refused, and no existing booking is named (report; V6 proves TRUCK_ALREADY_BOUND refuses a second bind engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| The elevator receipt links the source lot to the received lot and posts the handling… | gap holds | gap: the received lot id exists in the engine (L-...-ELEV) but no view shows it - SettlementReceiptView has only ticket, lot, day and net - so the source -> received link and the once-only handling fee cannot be verified (report; V9/V10/V11 prove the deterministic receipt id, the once-only 3c/bu fee and carried provenance) [assertion: Error: expect(locator).toBeVisible() failed] |
| Wet holding and contamination follow the lot into every buyer | gap holds | gap: the price board quotes buyers per lot but carries no wet-holding clock or contamination flag into the buyer decision (report; gate 8 keeps the pest gate live at haul completion, but P5-02 leaves trailer carryover unreachable) [assertion: Error: expect(locator).toBeVisible() failed] |
| One truck's breakdown visibly pauses the combine | gap holds | gap: a truck's repair state is shown on its own card, but nothing binds it to the combine across desks, so no paused combine is shown anywhere (report; gate 4 proves a broken truck pauses its haul order and holds the shared slot engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw lot id, tool name or JSON appears on a player surface; the source and received… | UNEXPECTED FAIL | Error: the tool name "get_elevator_matrix" must not appear · expect(received).not.toContain(expected) // indexOf · Expected substring: not "get_elevator_matrix" · Received string: "Farm office Day 1 · morning · $100,000.00 cash · 65 records Close Overview Fields Crops Land Animals Apiary Dairy Perennials Equipment People Money Counterparty Market Processing… (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--c16c1--a-human-label-beside-them-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--c16c1--a-human-label-beside-them-/error-context.md) |
| Load tonnes, fuel litres and distance are bounded, unit-labelled and defaulted to the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Quantity to deliver') · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--1eb9d--reads-not-published-not-0-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--1eb9d--reads-not-published-not-0-/error-context.md) |
| The load dialog shows the deal (tonnes, fuel, round cost, cash before → after, axle… | gap holds | gap: the wizard previews quantity x net quote minus handling only - no tonnes, fuel, round cost, cash before -> after or axle margin - and no in-dialog receipt offers "Do another" (report; P5-03: freight posts at booking and is not reversed on refusal or cancellation) [assertion: Error: expect(locator).toBeVisible() failed] |
| The hauling planner is 360 px overflow-free and axe serious/critical clean, with the… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--0b5ce-sal-verdict-named-in-words-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-05--0b5ce-sal-verdict-named-in-words-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `An over-limit load is refused before dispatch with the limit and the load shown` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Quantity to deliver') · Expected: visible · Timeout: 20000ms.
- **New truth** - `No raw lot id, tool name or JSON appears on a player surface; the source and received…` fails before its gap marker: Error: the tool name "get_elevator_matrix" must not appear · expect(received).not.toContain(expected) // indexOf · Expected substring: not "get_elevator_matrix" · Received string: "Farm office Day 1 · morning · $100,000.00 cash · 65 records Close Overview Fields Crops Land Animals Apiary Dairy Perennials Equipment People Money Counterparty Market Processing….
- **New truth** - `Load tonnes, fuel litres and distance are bounded, unit-labelled and defaulted to the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByLabel('Quantity to deliver') · Expected: visible · Timeout: 20000ms.
- **New truth** - `The hauling planner is 360 px overflow-free and axe serious/critical clean, with the…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- The hauling dialog has no `Quantity to deliver` field.
- `get_elevator_matrix` leaks as a raw tool name on a player surface.
- Axe at 360 px reports `scrollable-region-focusable`.
<!-- test-run-evidence:end -->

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
| Guided haul loop (Book -> Haul -> Settle) | yes | yes | partial | `HaulSettleWizard` (`haul-settle-wizard.tsx:15-267`), opened from `settlement-desk.tsx:330-343`; stage words (`haul-plan.ts:8-31`) |
| Truck tile with condition, fuel and booking | partial | partial | no | `MachineRow` shows condition, Down and repair days only (`equipment-desk.tsx:239-282`); machine fuel list (`equipment-desk.tsx:941-970`); per-machine booking board (`equipment-desk.tsx:1669-1715`) |
| Load gate: payload, GVW, axle, CDL, frost | no | no | no | Engine `haulLoadGate` (`crop-haul.ts:391-465`) is called at `logistics.ts:725` and `:1142`; `MachineView` projects no payload or axle (`protocol.ts:2974-3060`) |
| Hauling planner with distance, fuel and time | partial | partial | no | Estimate rows are quantity x net quote minus handling (`haul-plan.ts:41-72`), shown at `haul-settle-wizard.tsx:113-147`; `ElevatorView.freightCentsPerKm` is published (`protocol.ts:1228`) and never read |
| Destination board with capacity and slots | yes | yes | no | `DestinationBoard` (`destination-board.tsx:45-180`) from `destinationBoard` (`haul-plan.ts:157-214`); ranked matrix named as not published (`haul-plan.ts:129-142`) |
| Delivery board booked / in transit / received | partial | partial | partial | Delivery queue table (`settlement-desk.tsx:394-488`); booking list (`haul-settle-wizard.tsx:214-250`); no per-truck slot or in-transit card |
| Wet-holding clock while in transit | no | no | no | Wet hours appear only on storage lots (`storage-desk.tsx:814-885`) and in `SaleableLotView.wetHoldingHours` (`protocol.ts:1116`) |
| Elevator receipt and source -> received lot link | partial | partial | partial | Estimate ticket (`haul-settle-wizard.tsx:118-123`); receipt board (`settlement-desk.tsx:389-391`) with `SettlementReceiptView` (`protocol.ts:1383-1391`); no received lot id in the UI |
| Lot provenance card | no | no | no | One provenance line in the lot quality rows (`lot-quality.ts:190-193`) from `SaleableLotView.provenanceLotId` (`protocol.ts:1122`) |
| Mixing / contamination warning | yes | yes | no | `mixingWarning` (`lot-quality.ts:261-272`) rendered at `haul-settle-wizard.tsx:110-112` |
| Refusal in plain language with a next step | partial | partial | partial | `OutcomeBanner` + `explainCode` (`outcome-banner.tsx:180-190`); `NOT_AT_ELEVATOR` and `ELEVATOR_REJECTED` copy (`language.ts:219`, `:298`) |
| Split load across trucks | no | no | no | Only a free quantity input (`haul-settle-wizard.tsx:176-189`); no truck rows or remaining payload |
| Refuel and repair | partial | yes | partial | Fuel card with reserve and held orders (`equipment-desk.tsx:814-1035`); `MachineCareWizard` (`machine-care-wizard.tsx:13-164`) |
| Sell grain | yes | yes | partial | `GrainSaleWizard` (`grain-sale-wizard.tsx:38-173`) with the estimate ladder (`:133-160`) |
| Manual truck / lot / destination pickers | no | partial | no | `DestinationBoard` is a read-only board; `entity-choices.ts` offers fields, herds and housing only (`entity-choices.ts:4-178`) |

## Gaps

- `haul-settle-wizard.tsx` is a two-step lot/delivery launcher. It never shows payload, GVW, axle weights, CDL or spring frost, although the engine gate refuses all of them (`crop-haul.ts:391-465`).
- `MachineView` (`protocol.ts:2974-3060`) projects fuel, grain tank and odometer but no `payload_tons`, axle count or trailer-bed state, so no truck tile can be built from the wire contract even though `DealerMachineView` already carries `payloadTons` (`protocol.ts:2895-2925`) and the catalog carries `payload_tons` (`equipment.json:250-275`).
- The haul estimate (`haul-plan.ts:41-72`) prices quantity x net quote minus handling. It never shows distance, freight (`protocol.ts:1228`), fuel burn (0.35 L/km in `equipment.json:261`) or queue idle cost (`protocol.ts:1229`), and the drying dock is one sentence (`haul-plan.ts:64-71`).
- `settlement-desk.tsx:394-488` is a booking table, not a board: no per-truck slot, no in-transit card, no wet-holding clock on a delayed load.
- The received lot id exists in the engine (`logistics.ts:1450` matches `L-...-ELEV`) but no view shows it, so the source -> received link and the once-only handling fee cannot be verified by the player.
- No trailer-clean step in the guided flow: `clean_trailer_bed` is the engine's enabling tool (`crop-haul.ts:40`) and has no curated entry in `action-catalog.ts`.
- A truck breakdown does not visibly pause a combine: there is no harvest dashboard and no cross-desk binding between the truck and the field order.
- Delivery bookings are readable (`deliveryBookings`, `integrity-plan.ts:304-328`) but are not tied to a truck id, so a double-booking can be neither seen nor refused in the frontend.
- No CDL or driver card anywhere; CDL exists only as a certification label (`action-fields.ts:176`) and a glossary term (`glossary.ts:624`).

## Proposed UX

- **Truck tile** on the Equipment desk beside the fuel card: one row per truck with a condition gauge, hours and service chip, fuel litres and range, trailer state ("Clean" / "Last carried corn"), driver and one booking chip. A grounded truck shows the booking it blocks.
- **Hauling planner** opened from Settlement, four steps: Source -> Destination -> Load gate -> Review.
  1. Source lot cards with tonnes, moisture, grade and wet-holding hours.
  2. Destination picker reusing the destination board rows, with slot day, free bushels, handling rate and queue days.
  3. Load gate: a horizontal bar of tonnes against 25 short tons, per-axle bars against the seasonal limit, CDL check and frost notice, ending in a sentence verdict ("Legal load: 23.4 of 25 short tons") or ("Refused: 2.1 short tons over the limit").
  4. Review: tonnes, distance, estimated fuel, expected receipt grade, handling fee and net, each projection labelled and each unknown reading "not published".
- **Delivery board** replacing the table: Booked / In transit / Received columns, one card per load with truck name, lot label, due day, and a delay flag that expands to the wet-holding clock.
- **Elevator receipt** after settlement: source lot, received lot, tonnes, moisture, grade, handling fee and net, each line with a one-line explanation and a "View provenance" link.
- **Provenance card**: a vertical chain field -> source lot -> received lot -> buyer with the grade stamp at each hop and the settled price at the end.
- **Split-load dialog** from a load-gate refusal: two rows (truck 1, truck 2) with live totals and each truck's remaining payload, and a disabled row when a truck is grounded with the reason.
- **Refusal recovery block** that keeps the load and destination selected and offers the next valid action as buttons: Split, Book, Clean trailer, Repair, Use second truck, Wait for thaw.
- **Progressive disclosure**: the truck tile shows one booking chip; the board is one tab in Settlement; the receipt and provenance open from the delivered card, never all at once.

## Data and server needs

- Project `payload_tons`, axle count, trailer-bed last product and cleanout day into `MachineView` or a new `TruckDetailView`; the catalog already carries `payload_tons` and `fuel_l_per_km` (`equipment.json:250-299`).
- Surface the `haulLoadGate` verdict as a preview (code, capacity in bushels and short tons, load, per-axle figure, spring limit). Today only the final tool refusal carries it (`logistics.ts:725`, `:1142`).
- Add `receivedLotId`, `handlingFeeCents`, `freightCents`, `distanceKm` and the wet-holding clock to the delivery booking projection; `SettlementReceiptView` has only ticket, lot, day and net (`protocol.ts:1383-1391`).
- Expose `ElevatorView.slots` per truck in the planner (`protocol.ts:1221-1233`) instead of aggregate queue days only.
- Surface CDL and driver assignment from the crew projection, or state "not published" if the engine has no truck-driver binding.
- Add truck, lot and destination choices to `entity-choices.ts` so Manual mode binds them instead of free-typing ids.

## Accessibility

- Keyboard path: Settlement -> Guided haul & settle -> lot -> destination -> load gate -> review -> confirm -> receipt; Escape closes one wizard step and returns focus to the opening button (`haul-settle-wizard.tsx` uses the shared `ChoreWizard`).
- Payload, axle, moisture and grade are icon plus text plus number; the over-limit verdict is a sentence, not a red bar alone.
- Tonnes, short tons, bushels, km or miles and litres or gallons with toggles; tabular figures in the board and the receipt.
- Reduced motion: the delivery board moves cards in place; no truck animation is required to read a status change.
- Tooltips for GVW, axle limit, spring frost, wet holding, trailer carryover and provenance from `glossary.ts`.
- The load gate announces its refusal with `role="alert"` and moves focus to the next valid action; the wizard and board fit 360 px with no horizontal overflow and Confirm is a 44 px target.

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

- Payload gates, axle limits, wet holding, spoilage and elevator settlement are engine models (`crop-haul.ts:391-465`); the UI displays them.
- Truck capacity, fuel burn, receipts and lot provenance are engine/catalog truth (`equipment.json:250-299`, `logistics.ts:1450`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
