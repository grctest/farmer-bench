# Feedlot pen - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-04-feedlot-cattle.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Buy a pen of feeder cattle, pour on the grain, keep them cool and healthy, and turn them into high-grading carcasses - a tight 180-day finishing run where the grade at the end is the score.

## Goals

- Make the finish a visible arc: placement weight, phase sequence, daily gain, target weight and carcass grade.
- Teach that grade is earned: grain-plus-hay finishing, steady water, good pen conditions and health all raise it; grass-only lowers it.
- Make the phase sequence a player concept: a gap between starter, grower and finisher shows a gain penalty instead of silently slowing growth.
- Make the sale a single, satisfying settlement at graded price per lb.
- Keep welfare and compliance visible: heat, mud, pen cleaning, withdrawal before slaughter.

## Where it appears

- **Guided Farm:** a Cattle pen card with head, average weight, days on feed and phase chip; a Pen detail screen; suggestions like "Pen ready to finish - book a sale".
- **Manual:** livestock tools (`buy_livestock`, ration, husbandry, health, sale, manure) scoped to the pen, plus facility tools.
- **AI cockpit:** the model's placement, ration and sale calls with the resulting grade and ledger line.

## Core loop

1. **Notice** the pen strip: head, kg, days on feed, phase, health and heat badge.
2. **Choose** - place feeders, pick a facility, set the ration, clean the pen, treat, or sell.
3. **Confirm** with a preview: placement cost, feed per day, projected finish date, projected carcass value by grade.
4. **See** the settlement: carcass weight, grade, price per lb and cash in the journal.
5. **Re-place** the pen from the empty state or compare a second pen.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Place feeder cattle | Shop > Animals | Head (0-60), pen facility | Debits cash at the published per-head price, fills the pen |
| Choose pen facility | Pen > Home tab | Confinement barn / open lot | Sets capacity, manure handling and compliance profile; shown before purchase |
| Set finishing ration | Pen > Feed tab | Grain, hay, silage substitute | Daily kg and water; a missing component cuts gain; grass-only caps grade |
| Clean pen | Pen > Home tab | - | Improves pen condition; dirty pens hurt health and gain |
| Treat / vet | Pen > Health tab | Treatment | Cost plus withdrawal before slaughter |
| Sell pen | Pen > Sell tab | Buyer | One graded-carcass settlement at price per lb |
| Spread manure | Holdings > Manure | Field, amount | Returns nutrients within setback and capacity |

## Screens and panels

- **Pen header:** head, average kg, days on feed of 180, phase chip, daily gain, FCR, health, heat badge.
- **Phase strip:** Starter -> Grower -> Finisher as three connected steps, with the current step filled and a warning icon if the sequence has a gap (and the gain penalty it causes).
- **Home:** facility card (capacity, CFO/non-CFO note in plain words), stocking density bar, pen condition meter, mud/heat note.
- **Feed:** ration builder with the required grain + hay, a silage substitute slot, water demand, and a live "expected daily gain" estimate that drops when the mix is wrong.
- **Finish curve:** a weight chart 380 -> 650 kg with the projected market date and a "sell window" band.
- **Sell:** grade forecast (A / B / C) with the factors that push it up or down, carcass weight estimate, price per lb, and a compare "sell now / hold one week" card showing feed cost versus gain.
- **Empty state:** "Pen empty. Placing up to 60 feeder cattle costs X¢/head and takes about 180 days to finish."

## Feedback and consequences

- **Before commitment:** placement cost, facility capacity and compliance note, ration cost per day, projected finish date and grade band.
- **After commitment:** daily gain entries in the journal at week boundaries, phase-change lines, and the final carcass settlement.
- **Warnings:** heat window, water empty, phase-sequence gap, grass-only ration grade cap, active withdrawal, pen over capacity, pen dirty.
- **Grade explanation is mandatory:** the sale result shows why the grade was earned ("grass-only ration capped the grade", "heat stress cost 12 kg").

## Progression and unlocks

- **New player:** "Place your first pen" -> "Reach the finisher phase" -> "Sell a graded carcass".
- **Mid game:** the grade forecast and the phase-gap warning unlock after the first sale; facility choice expands.
- **Later:** multiple pens, contract buyers and AI cockpit pen comparison unlock with farm scale.

## Failure and recovery

- "This pen holds at most 60 head. Reduce the count or use another pen." -> "Edit count".
- "No pen facility has room. Assign or build a facility first." -> "Choose facility".
- "The ration is missing hay - gain will drop." -> "Fix ration".
- "This animal is under withdrawal for 6 more days and cannot be slaughtered." -> "View withdrawal".
- "The starter-grower-finisher sequence was broken; daily gain is penalized." -> "Review phases".
- Errors persist as cards until resolved; nothing is lost by a refused action.

## Workers and automation

- Feeding, pen cleaning, health checks and manure handling are work orders; the crew panel shows coverage and the cost of uncovered chores.
- The auto feeder and auto scraper appear as machine cards with condition, power and what they automate; manual action stays possible.
- AI cockpit: the model's placement and sale decisions are shown with the grade outcome they produced.

## Accessibility and comfort

- Keyboard path map -> pen -> tabs -> dialog; the sale dialog traps focus and returns it on close.
- Phase and grade use text plus icons, never color alone.
- Weights and prices use tabular numerals with units and locale formatting.
- The weight curve has a text summary and a data-table view.
- Reduced motion removes the pen-fill animation.

## Acceptance criteria

- [ ] A student can place, feed, finish and sell a pen without reading JSON or a tool name.
- [ ] Placement and sale have a preview and confirmation; the sale shows grade, weight and price.
- [ ] The carcass settlement lands in the journal/inbox and is inspectable.
- [ ] The three-phase sequence and any gap penalty are visible as player concepts.
- [ ] Facility capacity and its compliance character are shown before purchase.
- [ ] A grass-only ration warns that the grade will be capped before the player commits.
- [ ] Heat and water problems surface before gain collapses.
- [ ] Withdrawal blocks slaughter and states the remaining days.
- [ ] Two pens can be compared and a second finishing cycle is possible.
- [ ] Manure from the pen is visible and usable.

## Core dependencies (out of scope)

- Growth, FCR, phase gain penalties, heat response and mortality are engine calibration.
- Carcass grading rules and buyer prices are engine/catalog truth.
- Facility compliance categories (CFO thresholds) are engine rules; the UI translates them to plain language.
- THI weather and storm/power events come from environmental systems.
