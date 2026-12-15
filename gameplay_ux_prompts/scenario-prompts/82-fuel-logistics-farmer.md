# Fuel-logistics farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/82-fuel-logistics-farmer.md`. Focus: the Guided Farm experience of keeping every tank full at an honest price over a full season.

## Player fantasy

You are the quartermaster of the fleet. Your machines never stop for want of a litre, because you know every tank, every tier and every delivery window. The satisfaction is a full yard tank bought at the right price, a work window that starts on time, and a burn ledger that adds up to the last litre.

## Goals

- **See the whole fuel picture**: machine tanks, usable fuel above reserve, yard diesel lots, pending deliveries, burn demand, work windows and shock warnings before a window.
- **Buy on the tier**: understand the 500 L and 1,000 L breaks, the delivery fee and the one honest unit price.
- **Respect the limits**: the 2,000 L yard capacity, machine tank capacity, the 5 L unreachable reserve and any yard reserve floor.
- **Time delivery**: order early enough for the next-morning delivery, and know when the pump premium beats waiting.
- **Account for burn**: weight uplift, terrain and calibration change consumption, and a dry tank pauses work.
- **Survive shocks**: bridge a price spike or rationing with inventory, without paying for fuel you never receive.

## Where it appears

- **Guided Farm:** a Fuel desk on the farmstead map; a yard tank gauge; a machine tank list; a price board with the tier ladder; a refuel dialog; a delivery queue; a shock banner; a burn ledger; a season fuel report; suggestion cards and journal/inbox lines.
- **Manual:** the fuel, machinery-logistics and input tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a fuel view of refuel calls, tank deltas and rejected order codes - brief here.

## Core loop

1. **Notice** the fuel board: yard gauge, machine tanks, incoming deliveries, burn forecast for the week, work windows and any shock.
2. **Choose** to refuel the yard, fill a machine, order diesel, or wait for a delivery.
3. **Confirm** after a preview that names litres, unit price with its basis, tier discount, delivery fee, total and tank after.
4. **See** the litres land, cash post, the delivery appear or arrive, and the burn ledger update.
5. **Plan** the next purchase around the work window, with the season fuel report as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read fuel status | Fuel desk | - | Yard tank, machine tanks, machine reserve, deliveries, burn and shocks |
| Refuel the yard | Fuel desk > Yard | Litres, grade | A yard delivery with tier price and fee, within 2,000 L capacity |
| Fill a machine | Fuel desk > Machine | Machine, litres | Fuel into the machine tank within its capacity and reserve |
| Order diesel | Fuel desk > Order | Litres, grade | A diesel order that arrives next morning and posts prepaid cash |
| Review deliveries | Fuel desk > Deliveries | - | Scheduled, in transit and delivered loads with their cash state |
| Review burn | Fuel desk > Burn ledger | Season | Hours, litres, uplift and cost per work order |
| Compare seasons | Season desk > Fuel report | Season | Fuel spend, stalled work and NAV across strategies |

- **Refuel dialog controls:** machine is a picker showing each machine's litres on board and capacity; litres is a bounded stepper/slider clamped to the usable headroom (tank capacity minus reserve) with the L unit chip and a default of "fill usable"; grade is a select (summer, winter) defaulted to the current season; the yard order defaults to the next tier break, not to a round number.
- **Price board:** every price is a labelled number with its basis ($/L delivered, $/L pump) and the tier ladder is a table, not a graphic - the row the current order sits in is marked in words.

## Screens and panels

- **Fuel board (always visible):** yard gauge with litres, capacity and incoming fuel; the machine reserve; a burn forecast in litres per day; the next delivery; the shock badge.
- **Yard tank gauge:** 2,000 L capacity, incoming litres included, and a fill control that stops at the safe maximum; any yard reserve floor is shown only if the engine enforces one.
- **Machine tank list:** machine, litres, capacity, burn rate, hours to empty, and "no fuel tank" for machines without one - never a silent exemption.
- **Price board:** the tier ladder (500 L, 1,000 L), unit price at each break, delivery fee, pump price, and the basis of every number.
- **Refuel dialog:** litres, grade (summer or winter), tier reached, unit price, fee, total, tank after, and cash after.
- **Delivery queue:** load rows with litres, ETA, prepaid amount and state; a duplicate order is merged, not doubled.
- **Shock banner:** the multiplier, the rationing limit, the remaining window and the inventory that covers it.
- **Burn ledger:** work order, hours, litres, uplift and cost, so the tank movement can be reconciled.
- **Empty state:** "No fuel on hand. The yard tank holds 2,000 L - order a first load or fill a machine at the pump."

## Feedback and consequences

- **Before commitment:** litres, unit price with components, tier discount, delivery fee, total, tank after, reserve state and cash after.
- **After commitment:** the order enters the queue, prepaid cash posts once, the delivery arrives in the morning, and the tank matches the load.
- **Warnings:** below reserve, a machine nearly dry, a work order that would run dry, rationing, a shock, and a tank that cannot take the full order.
- **Never hide:** the delivery fee inside the effective price, a partial or rationed delivery, the reserve that is not usable, or a work order paused for fuel.

- **In-dialog receipt:** an order or refuel ends on a receipt: litres ordered vs delivered, unit price with its components, fee, total prepaid, and the tank reading after - with `Do another`; a rationed delivery's receipt shows ordered, delivered and the cash reconciled to delivered.
- **Deal before commitment:** the preview shows cash before and after, tank before and after, and the one consequence that matters (a machine that stays dry, a tank that cannot take the whole load) - the same figures the receipt will show once the delivery lands, not a pre-discount summary.

## Progression and unlocks

- **New player:** one machine and the pump; "Fill the machine" -> "Start a work order" -> "See the burn".
- **Mid game:** the yard tank, tier buying, delivery timing.
- **Later:** multiple machines, shock cover, and the season fuel report.

## Failure and recovery

- "The yard tank only has 400 L of space. The order was reduced." -> The slider stops at the safe maximum and says why.
- "This machine tank is full." -> Show the capacity and the litres on board.
- "The order was rationed to 60%." -> Accept the partial load or wait; the cash is reconciled to the delivered litres.
- "A work order is paused: dry tank." -> Refuel the machine or the yard, then resume.
- "This delivery is already scheduled." -> Link to the existing load.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Fuel delivery is a work order: the queue shows the driver, the load and the arrival day.
- A yard refuel is an owner task; a machine fill can be assigned to the operator.
- No auto-buy: the game may warn about reserve, but the player confirms every purchase.

## Accessibility and comfort

- Full keyboard path: map -> Fuel desk -> yard or machine row -> refuel dialog -> confirm; focus is trapped and restored.
- Reserve, shock and rationing carry an icon and a word, never color alone.
- Units always: L, $/L, hours, %, with tabular figures for money and litres.
- The burn ledger is a table with a text summary; the gauge has a numeric text equivalent.
- Reduced motion removes the gauge fill animation; the settled litres remain. Sound is opt-in.
- 8th-grade copy; "tier", "reserve" and "rationing" are explained on first use.
- 360 px: the fuel board and refuel dialog fit one column with no horizontal overflow, the tier table scrolling inside itself rather than the page; 44 px stepper and confirm targets; axe has no serious/critical violations on the board and in the dialog; the gauge's accessible name states the litres and capacity it visibly shows.

## Player mental model and learnability

- **Prerequisites:** the student knows engines burn fuel, that tanks have a size, and that prices differ by where you buy.
- **Likely misconception:** that a litre is a litre - that pump, delivered and burned prices are the same. The price board must name each basis, and the burn ledger must reconcile.
- **First success:** filling the yard tank across a tier break and starting a work window with fuel to spare.
- **Teaching order:** read the gauge -> fill a machine -> buy a yard load -> time a delivery -> watch burn -> survive a shock.
- **Safe practice:** practice mode with a small tank; every order is previewed; a dry tank pauses work rather than destroying it.

## Usability risks

- **The pump price is compared with a delivered price** - prevention: every price names its basis and the same basis reconciles across gauge, dialog and work-order cost; recovery: a basis toggle.
- **The reserve is assumed usable** - prevention: the gauge shades the reserve and the fill control stops at the usable line; recovery: the dry-order warning explains it.
- **A partial delivery is read as full** - prevention: the queue row says "60% delivered" and the cash line matches; recovery: reorder the remainder.
- **A shock price is assumed permanent** - prevention: the banner shows the window and the inventory cover; recovery: the trend view shows the reversion.
- **A tank reading of "0 L" is shown when the engine has not measured it** - prevention: the gauge distinguishes empty from not measured with words; recovery: the next status read fills it.
- **The Order button is disabled with no visible reason** (no cash, tank full, no machine) - prevention: the reason is written under the button; recovery: the line links to the fix (sell a lot, fill a machine, pick another).
- **A rationed load's prepaid amount is mistaken for the delivered value** - prevention: the queue row shows both and the difference; recovery: the receipt reconciles cash to delivered litres.

## Emotional experience and pacing

- **Before:** stewardship and a touch of worry - the fleet depends on this.
- **During:** calm arithmetic - litres, tiers, windows.
- **After:** relief when the delivery lands and the window starts.
- **Peak and ending:** the peak is a dry-tank recovery that saves a work window; the ending is the season fuel report. Remove the feeling of busywork: the gauge and the tier ladder should make each decision quick.

## Juice and feedback moments

- **Yard tank fills** (level 2): the gauge rises to the delivered litres and the tier label settles; reduced motion: final level; sound: a quiet pump stop, opt-in.
- **Delivery arrives** (level 2): the queue row flips to delivered and the prepaid line converts; reduced motion: static row; sound: a low truck-door thunk, opt-in.
- **Tier break reached** (level 1): the ladder row highlights with the new unit price; reduced motion: static highlight; sound: none.
- **Dry-tank recovery** (level 3): the paused work order resumes and the burn ledger resumes from the same hours; reduced motion: final state; sound: a warm engine catch, opt-in.

## Open questions

- Should the yard reserve floor be a hard rule, a soft warning, or a player-set preference?
- Is a delivery fee best shown per load or folded into $/L?
- How much burn detail (uplift, terrain, calibration) is teachable before it is noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every fuel price names its basis and the same basis reconciles across purchase, tank and work-order cost.
- [ ] The yard gauge shows capacity and incoming litres, and the machine reserve is labelled; a yard floor appears only if enforced.
- [ ] The tier ladder shows the unit price at each break and the delivery fee.
- [ ] A machine with no fuel tank is labelled, not silently exempt.
- [ ] A delivery posts once and the tank matches the delivered litres, including a partial load.
- [ ] A dry tank pauses work and recovery resumes the same order.
- [ ] Any value the engine does not publish - a future price, a shock end date - shows an honest unavailable state.
- [ ] No raw tool name, JSON or product id appears on the fuel board or in the refuel dialog; every litre figure carries its unit and every price its basis.
- [ ] Litres are bounded by usable headroom with a default, grade defaults to the season, and the slider stops at the safe maximum with the reason stated.
- [ ] The dialog shows current tank, incoming litres and cash before the order beside the new choice, and the deal - unit price, fee, total, tank after, cash after - before commitment.
- [ ] Every order ends in an in-dialog receipt with ordered vs delivered litres and `Do another`; a partial delivery reconciles its cash line.
- [ ] Empty and not-measured tank states are worded differently; neither renders as a silent zero.
- [ ] The board and dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: an order larger than the tank headroom is clamped with the reason, and a rationed delivery posts cash for delivered litres only.

## Core dependencies (out of scope)

- Fuel pricing, discount tiers, delivery cost, supply shocks and rationing are engine models; the UI displays their outputs.
- Tank capacities, reserve, burn, uplift and dry-order pausing are engine rules.
- Prepaid expense, cash, inventory lots and NAV are engine authority.
- If the engine does not publish a future price or a shock duration, the UI shows an honest unavailable state rather than a UI forecast.
