# Wool, fish and carcass grading - gameplay UX prompt

> Adapted from `prompts/sales-prompts/21-wool-fish-carcass-grading-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Turn animals into a shelf of graded goods - a fleece with a staple score, a pond of fish sized and sorted, a carcass with a dressing yield - and learn which grade actually pays.

## Goals

- Show every animal product as a real, sellable lot only when it truly exists in the world's catalog.
- Make grade and dressing yield visible on the lot, in the quote and on the receipt.
- Teach that the same animal can produce different value: a better fleece, a heavier fish, a cleaner carcass.
- Make processor acceptance understandable: rejection and yield dockage are losses the player can see and respond to.
- Never display a product or a grade path the player cannot actually sell.

## Where it appears

- **Guided Farm:** Holdings > Animal products; a "This week at the processor" card; wool, fish and carcass lot cards; the sale dialog and receipt.
- **Manual:** the livestock-product sale form, the processor delivery panel, and lot rows with grade and yield fields.
- **AI cockpit:** the model's shear, harvest, grade and sell calls with the resulting lot grades and realized cash.

## Core loop

1. **Notice** the animal-product shelf: wool bales, fish lots and carcass lots, each with grade and yield.
2. **Choose** what to sell and where - a processor that accepts it, a buyer who pays for the grade.
3. **Confirm** with a preview: quantity, grade, dressing yield, acceptance odds and net price.
4. **See** the processor's ticket: accepted, docked or rejected, with the reason.
5. **Learn and adjust:** improve fleece care, fish growth or carcass handling before the next lot.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sell wool | Holdings > wool lot > Sell | Lot, buyer | Price per lb by grade settles to cash |
| Harvest fish | Pond card > Harvest | Pond, quantity | Fish lot with grade and weight |
| Send carcass to processor | Processor card > Deliver | Lot, processor | Accepted, docked or rejected with yield |
| Compare products | Animal products shelf | Sort by value | Products ranked by realized net |
| Inspect grade | Lot card > grade badge | - | Grade, yield and what moved them |
- **Control specificity:** Deliver picks the lot and the processor from lists, each processor row stating its acceptance rules inline; quantity is bounded to the lot, and the delivery slot is a date select defaulting to the next open one - no typed processor id or lot id.

## Screens and panels

- **Animal products shelf:** grouped by product (wool, fish, carcass) with total quantity, average grade and estimated value.
- **Lot card:** product, quantity and unit, grade badge, dressing-yield gauge, origin animal or pond, and freshness.
- **Processor ticket:** line items for gross weight, grade, yield, dockage and net; a big accepted/rejected stamp.
- **Sale dialog:** buyer picker with per-unit bids, a net estimate and a "what affects this price" expander.
- **Empty state:** "No animal products ready. Shear, harvest or process an animal first."

## Feedback and consequences

- **Before commitment:** quoted price per unit, expected yield, acceptance risk and net.
- **After commitment:** receipt, processor ticket, journal line and updated shelf value.
- **Warnings:** "This processor rejects live-weight lots", "Yield below 55% - a better-fed carcass would pay more", "This product is not accepted by any current buyer".
- **Hidden until earned:** grades the player has not produced yet stay as locked hints ("Breed or feed for a finer fleece to reach grade A").
- **The deal before commitment:** the delivery dialog shows gross weight, expected grade, dressing yield, dockage and net per processor, with acceptance rules on each option, so a rejection is not learned after the truck leaves.
- **The ticket is the receipt:** the processor result stays in the dialog as the accepted/docked/rejected ticket with its line items and "Deliver another lot"; a rejected lot stays on that stage with its reason attached.

## Progression and unlocks

- **New player:** "Sell your first wool bale" -> "Harvest your first fish crop" -> "Read a processor ticket".
- **Mid game:** multiple processors with different acceptance rules; fish grading after the first full pond cycle; carcass yield after the first slaughter.
- **Later:** breed- or feed-driven grade improvements, buyer contracts by grade, and AI cockpit grade trends across seasons.

## Failure and recovery

- "The processor rejected this load - grade below its minimum." -> "Retry at another processor" or "Improve the lot".
- "Your fish lot is below the saleable size." -> "Hold the pond longer."
- "No buyer takes this product today." -> "Hold it" with storage cost shown.
- A missing product is never shown as a greyed-out mystery; the player sees only products that exist, and an unowned one says which animal produces it.

## Workers and automation

- Shearing, fishing, hauling and processing are chores; the crew panel shows coverage and the processor queue.
- A rejected load returns to the holding pen with the reason attached, so the next worker action can fix it.
- In AI mode the cockpit shows why the model picked a processor and what the rejected alternative would have paid.

## Accessibility and comfort

- Keyboard path: Holdings > product group > lot > Sell/Deliver > confirm.
- Grade badges use letters plus a text label ("A - prime"); yield gauges carry a percentage.
- Units are explicit on every number (lb, kg, head, bu) and never switch silently.
- Tables offer a plain-language summary above a sortable grid.
- Reduced motion disables the shearing and filleting animations.
- At 360 px the processor ticket table stacks into labelled lines with no horizontal overflow, and delivery controls are 44 px.
- With the delivery dialog open axe reports no serious/critical violations; the accepted/rejected stamp's accessible name is its outcome text, and units (lb, kg, head, bu) are part of every number's name.

## Player mental model and learnability

- **Prerequisites:** the student has animals or a pond and can read a lot with a quantity and unit.
- **Likely misconception:** every animal product is sellable everywhere. The shelf must show only products that exist, and a lot card must say which animal or pond produced it.
- **First success:** shear one wool lot, sell it by grade, and read the receipt with the grade and price per lb.
- **Teaching order:** animal products shelf, lot grade and yield, processor ticket, buyer comparison, then breeding or feeding for a better grade.
- **Safe practice:** the sale dialog previews acceptance risk and net, and a rejected load returns to the holding pen with its reason.

## Usability risks

- **Sending a lot a processor rejects** - prevention: the processor card lists acceptance rules before delivery; recovery: the ticket keeps the lot and offers another processor or improvement.
- **Reading the yield gauge as a price** - prevention: yield is a percent labelled dressing yield, separate from the per-unit price; recovery: the ticket shows gross weight, grade, yield, dockage and net.
- **Trusting a grade badge with no detail** - prevention: the badge expands to grade, yield and what moved them; recovery: the inspection card links to the animals or pond.
- **A processor shown as available when it cannot take the lot** - prevention: the option is disabled with the blocking rule in text ("rejects live-weight lots"); recovery: another processor or the holding pen is offered from the same row.
- **An estimated yield dressed as final** - prevention: a projected dressing yield is marked "(estimate)" with its basis; recovery: the ticket shows the actual yield and any dockage against it.

## Emotional experience and pacing

- **Before:** pride in the animals and the coming products.
- **During:** the sorting and grading work should feel tangible and fair.
- **After:** learning which grade actually pays.
- **Peak and ending:** the accepted processor ticket is the peak; the shelf value after the sale is the ending. Remove the feeling of a mystery rejection.

## Juice and feedback moments

- **Product lot appears** (level 2): the lot card enters the shelf with grade and yield; reduced motion: static card; sound: none.
- **Processor ticket** (level 3): the accepted or rejected stamp lands after the line items; reduced motion: stamp and lines at once; sound: none for a rejection.
- **Buyer comparison** (level 1): net prices sort with the per-unit bid; reduced motion: same; sound: none.

## Open questions

- Do students understand dressing yield before the first carcass, or does the gauge need a worked example?
- Is a rejection instructive enough with just a reason, or does it need the next best processor listed?
- Should grade improvements from breeding or feeding be visible in the same season they are made?

## Acceptance criteria

- [ ] Every product shown on the shelf can actually be sold somewhere.
- [ ] Grade and dressing yield appear on the lot, the quote and the receipt.
- [ ] The receipt net equals the processor ticket total.
- [ ] A processor rejection is visible, explained and keeps the lot.
- [ ] Dockage or yield loss reduces the posted amount, not just the label.
- [ ] Unit of measure is shown consistently through the whole flow.
- [ ] The player can compare the same product across buyers before committing.
- [ ] The result appears in the journal and inbox and links back to the lot.
- [ ] Every product, grade and unit on the shelf exists in the catalog and can be sold somewhere; no placeholder product or grade path is shown.
- [ ] The delivery dialog states each processor's acceptance rule and the deal (weight, grade, yield, dockage, net) before Confirm, and ends in the ticket receipt.
- [ ] Yield is labelled as a percent with its basis and marked as an estimate when projected; a lot with no grade reads "not graded".
- [ ] At 360 px the processor ticket has no horizontal overflow, targets are 44 px, and axe is clean with the delivery dialog open.
- [ ] A test names that the receipt net equals the processor ticket total.

## Core dependencies (out of scope)

- Which animal products exist, their units, grade tables and price constants are catalog and engine truth.
- Dressing yields, fish grade thresholds and processor acceptance rules are engine calibration.
- Animal feeding, breeding and health effects on grade come from the livestock systems.
