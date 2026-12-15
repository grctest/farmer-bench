# Grain trucks and hauling - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/05-grain-trucks-and-hauling.md`. Focus: the Guided Farm experience of moving a harvest - two trucks, road limits, wet grain, elevator receipts and the shared slot that one broken truck removes.

## Player fantasy

You are the logistics half of harvest: the combine is only as fast as the truck that can take its grain. You want to feel the satisfaction of a tight hauling loop - load, road, receipt, back before the tank fills - and the real weight of an overloaded trailer, a delayed delivery, or a contaminated load that the elevator will not take.

## Goals

- **See the baseline**: `grain_truck_25t` and `grain_truck_second` condition, hours, service, calibration, fuel, trailers, source lots with moisture and grade, destination booking, route and road limits, crew and CDL.
- **Name the limit**: 25 short tons payload, 0.35 L/km, 300 L tank, GVW/axle limits, spring frost restrictions and the 7-day lead on the second truck.
- **Feel the first effect**: a payload refusal, a truck grounded, a delivery delayed, a wet lot started on its holding clock.
- **Watch it compound**: travel and fuel, wear on an overloaded axle, wet holding and heating, missed delivery penalties, repair debt.
- **See the spread**: a truck down starves the combine; a delayed load heats in the bin; a contaminated trailer carries into the next lot; one truck slot cannot be double-booked.
- **Find it after the year boundary**: wear, repair debt, lot provenance, receivables and buyer standing.
- **Act on the first warning**: overload refusal, low fuel, delivery booking missing, wet grain holding - each with cause, ids, deadline, action.
- **Recover at a real cost**: split the load, wait for thaw, repair, refuel, clean the trailer, rebook, use the second truck or a contractor.
- **Face the buyer**: a wet, contaminated or mixed lot is docked or refused; provenance follows it.
- **Reconcile**: source and received lot ids, handling fees, cash, receivables and NAV once.

## Where it appears

- **Guided Farm:** the Equipment desk truck tiles, the hauling planner (source lot, destination, truck, driver), the load-gate card with payload and axle limits, the delivery board (booked, in transit, received), the elevator receipt, and the lot provenance card.
- **Manual:** the hauling and logistics tool groups - truck picker, lot picker, destination picker, booking form.
- **AI cockpit:** the job view with the haul call, source and received lot ids, handling fee, and any refused load with its code.

## Core loop

1. **Notice** the haul card: grain waiting at the bin, truck fuel and condition, destination capacity and today's booking.
2. **Choose** the truck, the source lot and the destination - or to clean the trailer first.
3. **Confirm** with load tonnes, distance, fuel, expected receipt grade and the handling fee.
4. **See** the delivery board move the load to received, the elevator receipt post, and the source and received lot ids link.
5. **Plan** the next trip: refuel, repair the grounded truck, or switch to the second one before the combine stalls.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Book delivery | Elevator > Book | Destination, date, tonnes | Reserves a slot or refuses with a reason |
| Load and haul | Hauling planner | Truck, source lot, destination | Moves grain; checks payload, GVW, axle and CDL |
| Split load | Load-gate card | Tonnes per truck | Legal partial loads across both trucks |
| Refuel | Fuel board | Truck, litres | Posts fuel cost |
| Repair truck | Repair shop | Truck, component | Posts downtime and parts |
| Clean trailer | Care wizard > Clean | Truck | Clears cross-lot contamination refusal |
| Wait for thaw | Load-gate card | Route | Removes the frost restriction after the date |
| Sell grain | Market | Received lot, buyer | Settles grade, fee and net once |

- **Control specificity:** the destination is a picker of booked elevators (never a free-text id), the source lot is a picker showing moisture, grade and tonnes on hand, and the truck is a picker showing fuel, condition and current booking.
- **Bounds, units and defaults:** tonnes is a bounded number (short tons, step 0.5, default the truck's legal remaining payload, maximum the smaller of the 25-short-ton payload and the elevator's booked slot); litres and distance carry their units and clamp on blur with a plain reason.

## Screens and panels

- **Truck tile:** condition, hours, service, fuel, trailer state, driver, and the current booking.
- **Load-gate card:** payload, GVW, per-axle weight against limits, CDL check, spring frost notice, and a plain pass/refuse verdict with the over-limit number.
- **Hauling planner:** source lot (quantity, moisture, grade), destination (capacity, price basis), distance, expected fuel and time.
- **Delivery board:** a simple three-column board - booked, in transit, received - with the lot id on each card and delays flagged.
- **Elevator receipt:** source lot, received lot `L-<order>-ELEV`, tonnes, moisture, grade, handling fee, and the net.
- **Lot provenance card:** the chain from field to source lot to received lot to buyer with each grade stamp.
- **Empty state:** "No truck yet. Buy a grain truck and trailer from the Shop; you will need grain in a bin and a booked destination."

## Feedback and consequences

- **Before commitment:** tonnes, over-limit margin, distance, fuel, expected time, receipt grade estimate, handling fee - estimates labelled.
- **After commitment:** the board move, the receipt, the source and received lot deltas, the journal line.
- **Warnings:** overweight, axle over limit, no booking, no CDL, truck grounded, low fuel, wet grain, contaminated trailer, elevator capacity full.
- **Never hide:** that a lot was mixed, that a delay costs wet holding, that a receipt grade differs from the source grade and why.
- **Deal before commitment:** the load dialog shows tonnes x distance, fuel cost, the round cost, cash before → after, over-limit margin per axle and the expected receipt grade in one block before Confirm; a missing number says "not published", never 0.
- **In-dialog receipt:** the load, refuel and sale dialogs keep a receipt - source and received lot ids, tonnes, moisture, grade, handling fee and net - with "Do another" until dismissed, instead of closing into the delivery board.

## Progression and unlocks

- **New player:** one truck, one bin, one destination; learn load limits, road distance and receipt.
- **Mid game:** the second truck and shared slots, spring frost, contamination between lots, repair downtime.
- **Later:** receivables timing, elevator capacity, buyer standing, auction and collateral.

## Failure and recovery

- "This load is 27 short tons. The truck's limit is 25." -> Split the load.
- "Spring frost restrictions are active on this route. The heavier load is refused until the thaw date." -> Wait, or lighten.
- "The truck has no delivery booking at this elevator." -> Book a slot.
- "The truck broke down in transit. The load is delayed and the combine has no truck." -> Repair or use the second truck.
- "This trailer last carried a different crop. The elevator may refuse the load or dock it." -> Clean before loading.
- "The grain is at 21% and holding. Heating risk rises each day." -> Dry or deliver to a buyer that dries.
- Every refusal keeps the load and destination selected and names the next valid action.

## Workers and automation

- Truck driver bindings show CDL, fatigue and shift; an unqualified driver is refused.
- A custom hauler is a dated booking with a rate, shown beside the owned trucks.
- The plan queue can stage: clean trailer -> load -> haul -> unload -> return -> reload.

## Accessibility and comfort

- Keyboard path: haul card -> planner -> destination -> confirm -> receipt.
- Payload, axle, moisture and grade are icon plus text with numbers.
- Tonnes, short tons, bushels, km or miles, and litres or gallons with toggles.
- Reduced motion: the delivery board updates in place; no truck animation required.
- GVW, axle, spring frost, wet holding and provenance have plain-language tooltips.
- The load-gate and booking dialogs fit 360 px with no horizontal overflow; the split-load steppers and Confirm are 44 px targets, and axe reports no serious or critical violations in the hauling planner.
- The load-gate verdict's accessible name reads its visible content ("27 short tons, limit 25, refused") rather than a colour or an icon alone.

## Player mental model and learnability

- **Prerequisites:** grain must move from bin to buyer; trucks have weight limits; a receipt records what was delivered.
- **Likely misconception:** "more grain per trip is always better." The load-gate card must show the limit and what an overload does - refusal, wear, safety - not just a red number.
- **First success:** a legal full load delivered with a receipt matching the source lot.
- **Teaching order:** load limits -> booking -> receipt and provenance -> shared slots -> wet holding -> contamination -> repair.
- **Safe practice:** practice mode; loads are checked before dispatch; splitting is free to try.

## Usability risks

- **A student overloads because the truck looks empty enough** - prevention: the load-gate shows tonnes versus limit and axle weights before commit; recovery: split the load.
- **A truck is double-booked** - prevention: the board shows one slot per truck and refuses a second bind; recovery: the refusal names the existing booking.
- **A wet lot is blended into a dry receipt** - prevention: the receipt shows source moisture per lot and the destination's acceptance; recovery: dry first or accept the dockage.
- **A delayed load is believed fine because it will arrive** - prevention: the board shows the wet-holding clock and the heating risk while in transit; recovery: divert to a dryer or a buyer that dries.
- **The destination picker lists an elevator with no booked slot, greyed or not** - prevention: unbooked elevators are disabled with the reason in text ("no slot today - book first") and the booking action beside them; recovery: book, then the same picker keeps the lot and truck selected.
- **The receipt grade estimate is read as the settled grade** - prevention: the estimate is labelled and dotted-underlined until the receipt posts; recovery: the receipt shows the settled grade with its dockage lines and the difference explained.

## Emotional experience and pacing

- **Before:** the pressure of a harvest moving faster than the trucks.
- **During:** satisfying rhythm when the loop is tight; tension when a truck is down.
- **After:** relief at a clean receipt; a careful check when one is docked.
- **Peak and ending:** the peak is both trucks cycling without stalling the combine; the ending is the year's grain receipts and the buyer relationship. Remove boredom: the hauling loop should be short and readable, not a wait.

## Juice and feedback moments

- **Load received** (level 2): the elevator receipt slides in and the source and received lot ids link; reduced motion: final receipt; sound: a soft scale tick, opt-in.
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
- [ ] No raw lot id, tool name or JSON appears on a player surface; the source and received lot ids show only where they disambiguate, with a human label beside them.
- [ ] Load tonnes, fuel litres and distance are bounded, unit-labelled and defaulted to the legal payload; an unpublished value reads "not published", not 0.
- [ ] The load dialog shows the deal (tonnes, fuel, round cost, cash before → after, axle margin) before Confirm, and ends in a receipt with "Do another".
- [ ] The hauling planner is 360 px overflow-free and axe serious/critical clean, with the refusal verdict named in words.

## Core dependencies (out of scope)

- Payload gates, axle limits, wet holding, spoilage and elevator settlement are engine models; the UI displays them.
- Truck capacity, fuel burn, receipts and lot provenance are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
