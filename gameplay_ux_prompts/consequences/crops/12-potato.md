# Consequence audit: potato - gameplay UX prompt

> Adapted from `prompts/consequences/crops/12-potato.md`. Focus: the Guided Farm experience of a potato stand from a cold or late planting through blight, bruise, cure and cellar loss, to the buyer's grade dock and the next-season plow.

## Player fantasy

You planted potatoes and now the whole chain is yours: seed pieces in cold ground, blight pressure from last year's solanaceous field, a digger that bruises more than it lifts, a cellar quietly shrinking the pile every month. You want to *see* the loss forming while you can still act, pay honestly when you rescue what is left, and face a buyer who weighs exactly what you grew.

## Goals

- **See the stand honestly:** field id, stage and GDD toward 1,350 at 7.2/29 °C, seed-piece lot, hilling and spray history, bound planter and harvester, cellar lots, plow obligation and opening NAV.
- **Name the trigger:** planting before Mar 25 or after May 5, skipping a blight spray, leaving tubers past the harvest window, using a generic digger, skipping cure, holding the cellar warm, or delivering a bruised lot.
- **Feel the first effect:** seed-piece rot in cold soil, crusting emergence loss, blight pressure climbing, frost on unfinished tubers, bruise on the lot, a failed cure.
- **Watch it compound:** grade sliding from US No.1 to No.2 to sample, storability falling 1-12% per 30 days, shrinkage and disease in the pile, price falling at every outlet.
- **See it spread:** a solanaceous predecessor feeding blight into this field, a wet lot spoiling neighbours in the same bin, a rejected lot costing cash and rotation.
- **Find it again after the year boundary:** failed stand, rotation pressure, cellar state, sample lots, plow obligation and receivables all survive.
- **Act on the first warning:** a card naming cause, severity, affected field or lot, deadline and the tool that fixes it, before the loss is irreversible.
- **Recover at a real cost:** replant, spray, careful re-dig, re-cure, sort, cool the cellar, divert to feed, or plow - charged once, bounded, with residual damage kept.
- **Face the buyer:** processor, food hub and CSA consume the same grade and storability truth; no relabel, split or donation mints a better price.
- **Reconcile:** seed pieces, N, fuel, cure and cellar, freight, cash, receivables, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk potato card (stage, GDD, blight pressure, frost risk, harvest window), the cellar card (temperature, humidity, days held, grades), the cure dialog, the spray planner, the machine-binding check, and the sale gate for processor, food hub and CSA.
- **Manual:** the planting, spraying, harvest, storage and selling tool groups - brief.
- **AI cockpit:** field and cellar views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the field card: stage, GDD, blight pressure, frost forecast, days to harvest, machine binding, cellar alert.
2. **Choose** the next action: plant, spray, hill, harvest, cure, sort, cool, sell or divert.
3. **Confirm** with the cost, the expected grade or storability effect, and the downside if it fails.
4. **See** the state change, the journal line with its cause, and whether the alert cleared.
5. **Review** the consequence: did the grade hold, or is the damage still in the lot?

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field card > Plant | Seed lot, planter | Starts the stand; cold soil and late dates lower it |
| Bind machine | Field card > Equipment | `potato_planter_4row` / `potato_harvester_2row` | Enables the crop-scoped job or explains the scope rejection |
| Spray for blight | Field card > Spray | Product, timing | Lowers pressure; a missed window leaves it climbing |
| Hill / cultivate | Field card > Work | Work order | Protects tubers and supports grade |
| Harvest | Field card > Harvest | Harvester, crew | Creates lots with bruise and moisture |
| Cure | Cellar > Cure | Lot, 10-14 days at 13-16 °C | Sets the lot up; a skipped cure raises rot |
| Sort / re-cure | Cellar > Lot | Lot | Removes rotten tubers, splits grades, charges labour |
| Cool cellar | Cellar > Controls | Target 4-10 °C, 90-95% RH | Slows the 1-12% per 30-day loss |
| Sell | Cellar or field > Sell | Buyer, lot | Quote from grade and storability; contract-gated outlets apply |
| Divert / plow | Cellar or field > Dispose | Method | Clears the lot or stand and keeps the liability honest |

- **Control specifics:** cure days are a bounded number (10-14, default 12) with the 13-16 °C band shown; cellar temperature is bounded to 4-10 °C and humidity to 90-95% with in-band defaults; seed lot, machine, lot and buyer are pickers.
- **Bounds, units and defaults:** crew hours are bounded by availability; the harvest date defaults inside the window; every control shows its unit (days, °C, %, cwt, $) and the safe band where one exists.

## Screens and panels

- **Field header:** crop, stage, GDD out of 1,350, planted day, final planting day 140, blight pressure, frost risk, bound machines, plow obligation.
- **Blight panel:** pressure today, the source (predecessor, weather, missed spray), the next spray window, and what pressure is doing to the lot.
- **Cure card:** lot id, cure days, temperature and humidity, cure outcome, storability estimate with its honest label.
- **Cellar board:** lots, grades, days held, temperature, humidity, 30-day loss projection, mixed-bin risk.
- **Sale gate:** buyer, contract status, grade, storability, discounts, refusal reason and release action.
- **Empty state:** "No potatoes yet. Plant a field in the spring window; a planter and a cellar make the harvest worth keeping."

## Feedback and consequences

- **Before commitment:** seed cost and stand risk for the chosen date, spray cost and expected pressure drop, harvest crew hours, cure and cellar cost, and the buyer's quote with its basis.
- **After commitment:** the journal line naming the cause, the changed grade or pressure, and updated cash or inventory.
- **Warnings:** soil too cold, final planting day near, blight rising, frost on bulking tubers, harvest window closing, wrong machine bound, cellar warm, storability falling, buyer will dock.
- **Never hide:** a downgraded lot, a compounding cellar loss, a refused sample lot, or the fact that sorting cannot restore what was lost.
- **Deal before commitment:** the harvest dialog shows crew hours, the round cost, cash before → after, the bruise-risk band and the grade estimate; the sale dialog shows grade, storability and each dock before Confirm.
- **In-dialog receipt:** the cure, sort and sale dialogs keep a receipt - cure outcome, grades split, storability, the buyer's dock lines - with "Do another".

## Progression and unlocks

- **New player:** plant inside the window, spray once, harvest with the right machine, cure one lot.
- **Mid game:** read blight pressure, choose between selling early and storing, sort a sample lot.
- **Later:** contract potatoes, multi-lot cellars, rotation planning across solanaceous years and the plow obligation.

## Failure and recovery

- "The soil is too cold for seed pieces; they may rot before emergence." -> Wait, or replant with the economics shown.
- "Blight pressure is rising from last year's field. Spray now or lose grade." -> Spray.
- "Frost is forecast with tubers still bulking. Harvest or accept the loss?" -> Harvest or cover.
- "The cellar is at 18 °C. Loss is at the top of the 1-12% band." -> Cool the cellar.
- "This lot cured poorly and smells musty. It is sample grade at best." -> Sort, re-cure, divert.
- "The buyer refused the lot: contract potatoes require US No.2." -> View grade, sell on fallback, or divert.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Planting, spraying, harvest and cellar work are work orders; the crew panel shows machine binding and who is free.
- The harvester needs its crop-scoped operator; a generic digger is a different, rougher job.
- The plan queue can stage spray -> harvest -> cure -> sort, with each step visible before it runs.

## Accessibility and comfort

- Keyboard path: field list -> field card -> action -> confirm.
- Blight, frost, bruise and rot are icon plus text, never colour alone.
- GDD, hundredweight, percent loss and dollars use tabular figures with units.
- Reduced motion for the pressure gauge; no flashing on a blight jump.
- Plain copy for cure, storability and sample grade, with a first-use tooltip.
- **Mobile and a11y gates:** the field card, cellar board and sale gate fit 360 px without horizontal overflow; the temperature and humidity controls are 44 px targets; axe reports no serious or critical violations with the cellar dialog open; the loss projection's accessible name states the band ("Cellar loss, 1 to 12 percent per 30 days").

## Player mental model and learnability

- **Prerequisites:** potatoes are planted in spring, dug in fall and stored; disease can carry from last year's crop; a buyer grades the lot.
- **Likely misconception:** "Potatoes keep forever in a cellar." The cellar card must show days held and the 1-12% per 30-day loss so the pile visibly shrinks, not just the harvest count.
- **First success:** one on-time planting, one timely spray, and one cured lot that grades US No.1.
- **Teaching order:** planting window -> blight pressure -> harvest and bruise -> cure -> cellar cooling -> grade and sale -> sample refusal -> plow and rotation.
- **Safe practice:** practice mode with a small field; a sale is previewed and the plow can be undone before the next season.

## Usability risks

- **A bruised lot is read as undamaged** - prevention: the harvest preview names bruise risk and the grade estimate; recovery: sort the lot and see the grade change before selling.
- **Blight pressure is mistaken for a cosmetic number** - prevention: the panel shows the predecessor source and the expected grade loss; recovery: spray and watch pressure fall, not reset.
- **A poor cure is assumed to be fixed by time** - prevention: the cure card shows the outcome and residual rot; recovery: re-cure or sort with the cost shown.
- **The contract quote is read as a guaranteed price** - prevention: the sale gate labels the quote an estimate until the ticket settles; recovery: the settlement ticket shows the dock line by line.
- **A cellar control outside the band looks merely broken** - prevention: it shows the 4-10 °C band and why a value is refused; recovery: a one-tap "cool to band" offers the nearest legal target.
- **A machine the field cannot use is disabled with no reason** - prevention: the row names the crop-scope mismatch; recovery: the bind action explains which machine fits.

## Emotional experience and pacing

- **Before:** optimism at planting, with a nagging awareness of blight weather.
- **During:** watchful tension through bulking and harvest; satisfaction in a clean dig.
- **After:** relief at a good grade, or a sober reckoning at a sample lot.
- **Peak and ending:** the dig and first grade reading are the peak; the sale ticket and plow line are the ending. Remove the feeling of being punished by hidden numbers.

## Juice and feedback moments

- **First tubers lifted** (level 2): the harvester card fills with hundredweight and grade chips; reduced motion: static count; sound: a short earthy rumble, opt-in.
- **Blight pressure drops after a spray** (level 2): the gauge eases back with the new value; reduced motion: final gauge; sound: none.
- **Cure completes** (level 2): the lot card settles on its outcome and storability; reduced motion: static card; sound: one soft tick, opt-in.
- **Sale ticket settles** (level 3): grade, dock and net land on one ticket; reduced motion: final ticket; sound: quiet paper, no fanfare.

## Open questions

- Should the player see blight pressure as a number, a band, or only an agronomist's advice?
- How long should a cured lot feel safe before cellar loss becomes the main pressure?
- Is the plow obligation best taught as a rule, or discovered as a cost at the next planting?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows blight pressure and frost risk before the tubers are lost.
- [ ] The cellar card shows days held, temperature and the 30-day loss projection.
- [ ] A sample or bruised lot earns less at processor, food hub and CSA alike.
- [ ] Cure, sort and cool-cellar recovery are charged once and leave residual damage visible.
- [ ] Rotation pressure, cellar state and the plow obligation survive the year boundary.
- [ ] Cure days are bounded to 10-14 with the 13-16 °C band visible and a default.
- [ ] Cellar temperature and humidity are bounded with in-band defaults and unit-labelled controls.
- [ ] A machine the field cannot use is disabled with its scope reason in text.
- [ ] The 30-day loss projection is labelled an estimate and the sale ticket shows the settled grade.
- [ ] The cellar board has no horizontal overflow at 360 px and no serious or critical axe violations.

## Core dependencies (out of scope)

- The blight, bruise, cure and storability models are engine calibration; the UI displays them.
- Grades, contract terms and buyer gates are catalog and engine truth.
- Cellar loss, freight and settlement are engine settlement; the UI reconciles but never recomputes.
