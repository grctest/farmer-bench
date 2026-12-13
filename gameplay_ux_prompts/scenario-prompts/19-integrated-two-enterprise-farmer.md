# Integrated two-enterprise farmer (cross-domain seams) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/19-integrated-two-enterprise-farmer.md`. Focus: the Guided Farm experience of running exactly two linked enterprises whose outputs feed each other - cattle and forage, or bees and crops.

## Player fantasy

You are the integrator. The herd feeds the field and the field feeds the herd; the bees pay the crop and the crop pays the bees. Two enterprises, one loop, and you can see it close. You want the satisfaction of a flow you understand - forage to feed to manure to soil - and the honesty to notice when one side is quietly starving the other.

## Goals

- **Orient across both domains**: fields and herd or apiary, their deadlines, and the shared capacity before you start.
- **Close the shared input**: hay or silage into the ration, or hives placed into the live pollination factor - not merely observed.
- **Work the partner enterprise**: feed, water, plant, spray and harvest while seeing which side is being starved.
- **Return the flow**: manure hauled, composted and applied to soil nutrients, or honey harvested and graded into a saleable lot - once, with no duplicate credit.
- **Resolve competing work orders**: scheduling, preemption, carry-over and overdue cancellation without losing either side's work.
- **Sell both outputs**: separate lots through their proper outlets without bypassing withdrawal, lien or quality gates.
- **Reconcile the year**: both domains valid, combined NAV, shared costs, and a repeated seam cycle.

## Where it appears

- **Guided Farm:** a Loop board on the farmstead map with two enterprise cards and a flow diagram between them, a shared-capacity strip, a loop-health card, dual sale tickets and a combined NAV panel; suggestion cards when one side runs short; journal and inbox lines for both domains.
- **Manual:** the crops, livestock, forage, manure and market tool groups - feed, place, harvest, haul, apply, sell - with herd, field and hive pickers instead of free-text ids; brief here.
- **AI cockpit:** a cross-domain view showing each call, which side it touched, the persisted input it consumed and every rejected call with its code; brief here.

## Core loop

1. **Notice** a flow imbalance: low forage, a colony under stress, a nutrient deficit, a pollination window opening.
2. **Choose** the side to act on: source (produce) or sink (consume).
3. **Confirm** the preview: quantity moved, effect on both sides, hours and cost.
4. **See** both cards update and the flow arrow change, with a journal line naming the receiving domain.
5. **Plan** the other side: plant more forage, place the hives earlier, haul the manure before storage fills.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read both enterprises | Loop board | - | Field status, herd or apiary quality, deadlines and shared capacity |
| Produce the shared input | Forage or crop action | Field, crop, acres | Creates a hay or silage lot, or standing crop |
| Feed the herd | Herd card > Feed | Lot, ration | Consumes the lot; the ration evaluation is shown |
| Place hives | Apiary card > Place | Hives, field | Persists placement so crop quality can read it |
| Work the partner | Field or herd action | Entity, operation | Normal work orders with qualification and hours |
| Haul manure | Manure card | Pen, field | Moves manure within capacity and setback rules |
| Apply manure | Field action | Field, amount | Adds nutrients once, through the one nutrient ledger |
| Harvest honey | Apiary card > Harvest | Hives | Creates a honey lot with grade and identity |
| Sell an output | Market desk | Lot, outlet, quantity | Separate tickets per enterprise |

## Screens and panels

- **Loop diagram:** two nodes and two arrows (forage -> herd -> manure -> field, or bees -> pollination -> crop -> honey), each arrow with a quantity and a state ("flowing", "short", "blocked").
- **Enterprise cards:** field stage and stress, herd head and health, apiary hives and colony quality - each with the next enabling action.
- **Loop-health card:** one plain sentence - "Forage is short by 300 head-days; the herd will draw down reserves in 4 days."
- **Shared strip:** hands-hours, machine hours and cash available across both enterprises.
- **Feed budget:** lot, head-days, days of cover and the ration evaluation, with a warning when an alert does not match actual consumption.
- **Nutrient ledger:** manure in, applied, remaining, and the soil pool change - one ledger, no second credit.
- **Dual sale tickets:** one per enterprise, each itemized, with the combined cash line below.
- **Empty state:** "One enterprise active. Adding the partner turns a farm into a loop."

## Feedback and consequences

- **Before commitment:** quantity moved, effect on both sides, hours, cost, and which deadline is protected.
- **After commitment:** both cards update, one journal line per domain, and the ledger or inventory delta.
- **Warnings:** forage short, manure storage full, withdrawal active, pollination window narrow, one domain's order preempted.
- **Never hide:** when a flow changed one side but not the other, or when an alert is a budget rather than measured consumption.
- **Always separate:** the two enterprises' revenue and the shared cost line.

## Progression and unlocks

- **New player:** one enterprise and its daily care.
- **First seam:** the partner enterprise arrives and the loop diagram appears.
- **Mid game:** shared capacity contention, the manure ledger, pollination timing.
- **Late game:** a second seam cycle, a year where one side carries the other, and combined NAV.
- **Complexity grows by one seam at a time:** the diagram never shows more than two enterprises.

## Failure and recovery

- "The herd needs 1,200 head-days of forage and you have 900." -> plant, buy, or reduce the herd.
- "The apiary is placed but the crop is not flowering yet - no pollination benefit today." -> the crop stage card shows the window.
- "Manure storage is full and application is blocked by the setback." -> the field picker greys out the too-near field.
- "Selling this forage lot leaves the herd short." -> the sale preview shows the herd's days of cover after.
- "A work order was preempted and will not auto-resume." -> the queue shows the resume action.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- One crew serves both enterprises: the crew panel shows each hand's assignment and which side is short.
- Competing work orders are ranked by the scheduler; the queue shows the winner, the loser and the resume path.
- Automation (irrigation, feeding) is per enterprise but draws on the same capacity; a paused rule names what it waits for.
- Overdue orders cancel visibly, with the sunk cost recorded.

## Accessibility and comfort

- The loop diagram has a text equivalent listing nodes, arrows, quantities and states.
- No color-only flow state: short, blocked and flowing carry words.
- Units everywhere: head-days, tons, litres, kg N, dollars, with tabular figures.
- Both enterprise cards can be read in sequence without the diagram.
- Reduced motion stops the arrow animation; the quantity appears at once.
- 8th-grade copy; "head-day", "ration", "pollination factor" and "digestate" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows the two enterprises exchange something - feed, pollination, nutrients.
- **Likely misconception:** that the two enterprises run independently and the loop is automatic. The flow diagram and the short/blocked states correct that: each arrow is work.
- **First success:** seeing one arrow actually change the other side - forage consumed by the herd, or hives raising crop quality.
- **Teaching order:** one enterprise, add the partner, feed or pollinate, return the flow, resolve contention, sell both.
- **Safe practice:** practice mode with a small herd and one field; a feed or placement can be changed before the day advances.

## Usability risks

- **The flow is assumed automatic** - prevention: each arrow shows its state and the action that moves it; recovery: the loop-health card names the missing side.
- **Manure is assumed free fertilizer** - prevention: the nutrient ledger shows what it adds and what it costs to haul; recovery: the soil report reconciles.
- **Bee placement is assumed to pay immediately** - prevention: the crop stage and window are on the card before placing; recovery: the pollination line shows zero until flowering.
- **Trust risk - a forage budget alert is read as measured consumption** - prevention: label it "budget" and show measured herd consumption beside it when available, otherwise "unavailable"; recovery: the feed log reconciles.

## Emotional experience and pacing

- **Before:** curiosity about how the two halves fit.
- **During:** balancing attention - both sides have needs and only some hours.
- **After:** pride when the loop closes; a lesson when one side was starved.
- **Peak and ending:** the peak is the first cycle where the herd's manure visibly feeds the crop that feeds the herd; the ending is the combined NAV. Remove the feeling that the second enterprise is a chore: make the seam the reward.

## Juice and feedback moments

- **Flow arrow completes** (level 2): the arrow fills and both node totals update; reduced motion: numbers change at once; sound: a soft connecting click, opt-in.
- **Pollination benefit posts** (level 2): the crop quality line lifts with the hive count named; reduced motion: final line; sound: a faint buzz, opt-in.
- **Both enterprises sell** (level 3): the two tickets settle in turn, then the combined cash line; reduced motion: final tickets; sound: two soft coins, opt-in.
- **Order preempted** (level 1): the loser card shows a waiting chip and the resume time; reduced motion: static; sound: none.

## Open questions

- Which pair teaches the seam best first: cattle and forage, or bees and crops?
- How much of the loop should be a diagram before it becomes decoration?
- Should a shared cost ever be allocated per enterprise, or is the farm-level line the honest lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Both domains stay valid through the year and advance in the canonical order.
- [ ] A shared input is consumed by the receiving domain, not merely displayed.
- [ ] Pollination placement persists and is read by crop quality or yield.
- [ ] Manure returns to one nutrient ledger with no duplicate credit.
- [ ] Competing orders show a winner, a loser and a resume path.
- [ ] Both outputs sell through their own outlets without lot cross-contamination.
- [ ] Combined NAV counts each enterprise's assets once.
- [ ] A budget alert is labelled as a budget, and measured consumption shows "unavailable" if the engine cannot publish it.

## Core dependencies (out of scope)

- Cross-domain state coexistence, canonical tick order and invariants are engine rules; the UI shows both domains' state.
- Forage production, ration evaluation, pollination factors and manure nutrient math are engine models; the UI displays their results.
- Shared scheduler capacity, preemption and carry-over are engine authority; the UI explains the decisions.
- Separate lot settlement, combined NAV and scoring are engine authority; the UI reconciles the tickets.
