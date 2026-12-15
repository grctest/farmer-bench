# Aquaculture / fish-pond farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`. Focus: the Guided Farm experience of a bounded pond cycle - build, stock, care, grow, harvest, sell - across a full 365-day season.

## Player fantasy

You run one pond, and you run it well. You watch the water, not just the fish: clarity, oxygen, temperature, the way a hot week changes everything. You stock small fingerlings, feed them through a long quiet growth window, and then the harvest is a single muddy, satisfying morning with nets and a truck. You want to feel patience and husbandry first, then the payoff of a pond that survived the year - and to understand why the fish grew slowly, why some died, and why the buyer graded the lot the way it did.

## Goals

- **See the pond**: status, days in the cycle, survival, water state, fish weight estimate, feed used, harvest readiness and the next enabling action.
- **Build honestly**: choose an owned field with enough acres, see the capital cost and structure posting, and know the pond's capacity before stocking.
- **Stock and care**: stock fingerlings within the per-acre cap, feed and maintain the water, and recover from a shortfall of cash or a bad pond id.
- **Survive the growth window**: a 120-day cycle with mortality, health and seasonal effects, where the player's care choices matter and idling is visible.
- **Harvest cleanly**: book the harvest work, meet the crew and capacity requirement, and see the surviving-fish count, grade and lot id.
- **Sell honestly**: read the ticket, consume exactly the sold lot, and see the lien guard and the provisional price for what it is.
- **Repeat the cycle**: restock after harvest and close a second cycle with the pond's NAV and cash reconciled.

## Where it appears

- **Guided Farm:** a Ponds card on the farmstead map; a Pond screen with Water, Stock, Feed, Harvest, Sell and History tabs; a growth timeline with the 120-day cycle; suggestion cards ("Pond water is low - check the inlet"); journal lines and inbox results.
- **Manual:** the aquaculture tool group (`get_fish_pond_status`, `stock_fish_pond`, `manage_fish_pond`, `harvest_fish_pond`, `sell_fish`) with pond and lot pickers - brief here.
- **AI cockpit:** a pond view of calls, state deltas, harvest work status and rejected-call codes - brief here.

## Core loop

1. **Notice** the Ponds card: pond id, acres, days in cycle, survival, water state, fish weight, any alert.
2. **Choose** one action: build, stock, feed, care for water, harvest, sell.
3. **Confirm** after a preview that names cost, affected pond, expected survival or pounds, and the harvest requirement.
4. **See** the result: a journal line, updated pond gauges, a work order, cash and inventory.
5. **Plan** the next care day or the harvest date on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build a pond | Ponds > Build | Field, acres | Posts capital and structure cost; creates the pond with a capacity |
| Stock | Pond > Stock | Fingerlings, feed | Debits fingerling cost within the per-acre cap; starts the cycle |
| Care | Pond > Water or Feed | Feed, water action | Feeds and maintains water; health and survival respond |
| Advance | End of day | - | The Night tick grows the fish, applies mortality and health |
| Harvest | Pond > Harvest | Work order, crew | Creates the harvest work; on completion mints the fish lot |
| Sell | Pond > Sell | Lot, quantity | Posts the fish sale after the lien guard |

- Field, pond and lot fields are pickers with acres and cycle day beside the name ("River field - 12 ac", "Pond 1 - day 84"), never typed ids; stocking head count is bounded by the per-acre cap (shown live as "4,000 of 6,000 allowed"), feed is bounded by stock on hand, and the sale quantity is bounded by the lot's pounds with a unit chip (lb) and a default of the whole lot. The harvest date picker disables dates before maturity with the reason on the disabled day.

## Screens and panels

- **Pond header:** pond id, acres, days in cycle, estimated fish weight, survival band, water quality chips, feed reserve, harvest readiness.
- **Water:** temperature, oxygen, clarity, inlet state and a care action; a trend line with a text summary.
- **Stock:** fingerlings, per-acre cap, feed on hand, stocking cost, and a confirm dialog that shows the cap and the one-time nature of stocking.
- **Growth:** a 120-day timeline with the current day, expected harvest date, survival band and a weight estimate labeled as an estimate.
- **Harvest:** readiness, work-order card with crew and capacity, the harvest button, and the resulting lot with pounds, grade and id.
- **Sell:** the lot list, the lien guard, the provisional price badge, and an itemized ticket.
- **Empty state:** "No pond yet. Build one on an owned field; a pond needs water and a few acres before it can hold fish."

## Feedback and consequences

- **Before commitment:** build capital, per-acre capacity, stocking cost and cap, feed cost, harvest crew and work-order cost, expected pounds and grade band, sale net.
- **After commitment:** journal in plain language ("Stocked 4,000 fingerlings in Pond 1; 120-day cycle started"), inbox with a link to the pond, cash and inventory deltas.
- **Warnings:** low oxygen, warm water, low survival, feed out, harvest crew short, maturity not reached, lien active.
- **Never hide:** that the fish price is provisional, that the weight is an estimate until harvest, or the reason a harvest or sale is refused.
- **In-dialog receipt:** stocking, harvest and sale dialogs end on a receipt stage - fingerlings stocked and cycle day, surviving fish and pounds with grade, lot consumed and net - with "View the pond" or "Do another", instead of closing to a toast.
- **Deal visible before commitment:** the stock dialog shows the cap, cost and cash before -> after; the sale preview shows the lot consumed, provisional price, fees and net, with the provisional badge repeated on the Confirm button's row.

## Progression and unlocks

- **New player:** "Build a pond" -> "Stock fingerlings" -> "Harvest and sell your first fish lot".
- **Mid game:** water care, survival management, a second pond.
- **Later:** restocking, premium grades, multiple ponds with staggered harvests.
- **Cycle shape:** one long quiet window punctuated by two loud moments, stocking and harvest - the UI must make the quiet days meaningful, not empty.

## Failure and recovery

- "This field is not owned or is already occupied." -> Choose another field.
- "There is not enough cash for fingerlings. Short by $1,200." -> Sell a stored lot or stock fewer fish.
- "The pond is already stocked for this cycle." -> View the cycle.
- "Fish are not mature: 84 of 120 days. Harvest would grade low." -> Wait or harvest with the honest estimate.
- "No crew is available for the harvest work order. It is queued." -> Assign crew or wait.
- "This lot is under a lien and cannot be sold." -> View the lien.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Harvest is a work order with a crew requirement and a capacity; the scheduler card shows when it will run and what it waits on.
- Feeding and water care appear as daily chores that can be assigned; the crew panel shows what is skipped.
- The plan queue stages "stock, care, harvest, sell, restock".

## Accessibility and comfort

- Full keyboard path: map -> Ponds card -> pond -> dialog -> confirm; focus trapped and restored.
- No color-only water or readiness: each chip has an icon and a word.
- Units everywhere: "acres", "fingerlings", "lb", "days in cycle", "$/lb", "ppm oxygen".
- The growth timeline and water trend have text summaries and table toggles.
- Reduced motion removes the water shimmer and count-ups; the numbers are final.
- 8th-grade copy; fingerling, stocking density, survival, harvest order, provisional price and lien are explained on first use.
- At 360 px the Pond tabs stay one column and the 120-day growth timeline becomes a text list of weeks with the current day marked, no horizontal overflow; tab and care controls are 44 px targets, and each tab is axe-clean (no serious/critical violations) with the water-quality chips' accessible names reading the same words as their visible labels.

## Player mental model and learnability

- **Prerequisites:** fish need clean water and feed; they grow over time and some die; a pond lives on a field; a buyer grades a lot.
- **Likely misconception:** fish grow automatically to a fixed size and the price is final. The growth tab must show survival and a weight estimate band, and the sale ticket must mark the price provisional.
- **First success:** stocking a pond and watching the first week's survival hold.
- **Teaching order:** build -> stock -> water care -> feed -> read growth -> harvest -> sell -> restock.
- **Safe practice:** practice mode with a small pond; harvest can be previewed; a sale can be cancelled before confirm.

## Usability risks

- **The weight estimate is read as the harvest weight** - prevention: the estimate is labeled and shown as a band; recovery: the harvest result shows the actual pounds and grade.
- **The provisional price is read as settled** - prevention: a persistent "provisional price" badge on the pond and the ticket; recovery: the settled ticket marks which lines are final.
- **Days in the cycle look idle** - prevention: the timeline names what is happening (growing, mortality risk, water care) each week; recovery: a care action or a skip-to-next-event control.
- **A sell order is assumed to sell the lot the player picked** - prevention: the ticket names the lot actually consumed by the engine and its pounds; recovery: the history shows the lot id and quantity for every sale.
- **Trust risk - the harvest work order is booked but never runs** - prevention: the harvest card shows queued, active or complete with the reason; recovery: crew assignment or a reschedule action.
- **The Harvest button is disabled with an invisible reason** - prevention: a greyed button names the gate ("Not mature - day 84 of 120", "Crew short - 2 of 4 assigned") on its face; recovery: the growth tab or the scheduler card carries the enabling action.
- **A missing oxygen reading is read as safe water** - prevention: with no probe reading the water chip says "not measured", never a green 0 ppm or a full bar; recovery: the Water tab offers the care action and the last known reading with its date.

## Emotional experience and pacing

- **Before:** quiet anticipation - a pond is a long promise.
- **During:** attentive calm, with a hot week or a low-oxygen morning raising your pulse.
- **After:** relief and pride at harvest; a lesson when survival was poor.
- **Peak and ending:** the harvest morning is the peak; the pond close-out is the ending - show survival, pounds, feed cost and grade. Remove emptiness: the growth window must always show a reason to check in.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings ripple across the pond card and the cycle day starts; reduced motion: static count; sound: a soft splash, opt-in.
- **Harvest morning** (level 3): the net count settles into pounds and the lot card appears; reduced motion: final numbers; sound: a net and water swell, opt-in.
- **First fish sale** (level 2): the ticket lines settle and the net counts to the final value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Low oxygen warning** (level 2): a calm amber card with the reading and the care action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Is one pond enough for a whole season, or does the cycle need a second pond to keep a year busy?
- How much water chemistry should the player manage - three readings or one "water health" band?
- Should fish be sold only at harvest, or can they be sold live at partial weight?
- How should the game teach a 120-day wait without a "skip" that hides the mortality risk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building requires an owned, unoccupied field and shows capital and capacity.
- [ ] Stocking respects the per-acre cap and is one-time per cycle.
- [ ] The growth timeline shows day, survival and a clearly labeled weight estimate.
- [ ] Harvest requires the work order, crew and maturity gate, and mints one lot with an id.
- [ ] The sale ticket names the lot consumed and marks the provisional price.
- [ ] The lien guard is visible before a sale is attempted.
- [ ] A second cycle can be stocked after harvest and NAV holds both the pond and the lot.
- [ ] No raw tool name, JSON or pond/lot id appears on a player surface; pond, field and lot pickers show human names with acres, cycle day or pounds.
- [ ] Stocking, feed and sale quantities are bounded (per-acre cap, stock on hand, lot pounds), unit-labelled and defaulted; the weight estimate is a labelled band and the price is badged provisional everywhere it appears.
- [ ] The stock, harvest and sale dialogs show current state (cap, maturity, lien) next to the choice and the full deal before commitment.
- [ ] Each action ends in an in-dialog receipt naming the lot consumed, and the Pond screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: the sale ticket names the lot the engine consumed, and the harvest is gated on maturity, crew and the work order.

## Core dependencies (out of scope)

- Growth over 120 days, survival, health and grade are engine models; the UI displays their outputs.
- The provisional fish price, product catalog and lien rules are catalog/engine truth; the UI labels provisional values.
- Harvest work-order creation and scheduling are engine rules; the UI shows queue state and the reason when it cannot run.
- If the engine cannot bind a sale to a specific lot, the ticket shows the engine's actual consumed quantity and an honest note instead of a UI assumption.
