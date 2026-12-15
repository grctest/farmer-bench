# Root and specialty harvest - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/08-root-and-specialty-harvest.md`. Focus: the Guided Farm experience of lifting roots and cutting flowers in their only window - bruising, frost, cure, cold chain and buyer rejection.

## Player fantasy

You are harvesting crops that will not wait and will not forgive careless handling. Potatoes that bruise on a stone and rot in the cellar, beets whose sugar falls with a late defoliation, flowers that are worth nothing if they are cut an hour wrong or warm on the drive to the florist. You want to feel the precision and the stakes - and to see a cold chain or a cure window as real work, not a checkbox.

## Goals

- **See the baseline**: `potato_harvester_2row`, `beet_defoliator_lifter` and `flower_cutter` condition, hours, service, depth and attachment settings, lead times, field crop, stones, soil, moisture, weather, lot ids, cooler or cellar capacity, florist demand.
- **Name the limit**: 150 hp at 2 ac/h for potatoes, 200 hp at 2.5 ac/h for beets, 55 hp at 2.5 ac/h for flowers, the `potato`, `sugar_beet`, `cut_flowers` and `sunflower_flowers` scopes, and the 35 / 42 / 7-day acquisition leads.
- **Feel the first effect**: a scope refusal, a bruise dockage on the lot, a defoliation-timing penalty, a flower grade drop from heat.
- **Watch it compound**: holding-window loss, frost exposure, cure and blight grade decline, flower decay, rot in the cellar, wear and downtime.
- **See the spread**: a bruised lot into the cellar, a hot truck into the florist demand cap, a long-lead breakdown into a missed window and unsellable inventory.
- **Find it after the year boundary**: lot grade, holding clocks, clamped roots, cooler state, cull history, repair debt.
- **Act on the first warning**: holding-window alert, frost forecast, bruise risk, cooler temperature, demand cap, breakdown - cause, ids, deadline, action.
- **Recover at a real cost**: re-cut, re-lift, cure, cool, sort and cull, repair with parts, hire - bounded and once-only.
- **Face the buyer**: root lots and flower bunches are graded, capped and refused; the implement sells for less if damaged.
- **Reconcile**: lot creation, cull, fees, repair, sales and NAV once.

## Where it appears

- **Guided Farm:** the Equipment desk specialist tiles, the lifting planner (field, depth, speed), the holding-window card for the root cellar, the flower cut planner with the grade window, the cooler card, the florist demand card and the repair shop.
- **Manual:** the harvest and machinery tool groups - harvester picker, field picker, cooler or cellar picker.
- **AI cockpit:** the job view with the harvest call, lot grade deltas and any refused scope or cooler with its code.

## Core loop

1. **Notice** the specialist card: crop ready or not, stones, frost forecast, holding window, cooler status, demand.
2. **Choose** the field, depth, timing - and whether to cure or cool first.
3. **Confirm** with acres, expected cwt or bunches, bruise risk, holding days and fuel.
4. **See** the lot appear with grade, the cellar or cooler fill, the demand update and the journal line.
5. **Follow up**: sort and cull, sell to the florist, repair a damaged implement before the next window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Configure implement | Machine > Configure | Tractor, implement, depth | Refuses a wrong scope or underpowered tractor |
| Harvest roots | Field plan | Field, harvester, depth | Creates the root lot with grade and bruise |
| Defoliate and lift beets | Field plan | Field, implement | Tops and lifts; timing affects sugar and tare |
| Cut flowers | Field plan | Field, cutter, bunch size | Creates flower bunches with harvest grade |
| Cure roots | Cellar card | Lot, days | Improves grade or stops rot where supported |
| Cool flowers | Cooler card | Lot, setpoint | Lowers decay within cooler capacity |
| Sort and cull | Lot card | Lot, share | Removes off-grade and posts the cull |
| Repair | Repair shop | Implement, parts | Posts downtime and cost |
| Sell to florist | Market | Bunches, price | Settles within the demand cap |

- **Control specificity:** the field, harvester and cooler are pickers (the field shows crop, stones and moisture; the implement its scope chip and power; the cooler its free space and temperature), and depth is a bounded number in cm, not free text.
- **Bounds, units and defaults:** depth defaults to the crop's recommended setting and clamps to the implement's range; bunch size is a bounded integer with a default; acres defaults to the full field; every figure shows cwt, bunches, %, °C or days.

## Screens and panels

- **Specialist tile:** condition, hours, service, depth setting, scope chip, lead-time note.
- **Lifting planner:** field stones, soil moisture, frost forecast, depth and speed, expected bruise risk, holding window.
- **Holding-window card:** cellar temperature and condition, days in window, clamp status, frost exposure forecast.
- **Flower cut planner:** grade window, bunch size, expected harvest grade, cooler space and the florist demand cap.
- **Cooler card:** temperature, humidity, capacity, lots inside, decay risk band.
- **Empty state:** "No specialty harvester yet. Buy a potato harvester and a tractor from the Shop; you will need a root crop, a cellar and a window."

## Feedback and consequences

- **Before commitment:** acres, expected cwt or bunches, bruise risk, holding days available, cooler or cellar space, fuel - estimates labelled.
- **After commitment:** settled lot grade, quantity, cellar or cooler delta, demand update, journal line.
- **Warnings:** wrong scope, stones high, saturated soil, frost, holding window closing, cooler full or warm, demand cap reached, implement broken, long parts lead.
- **Never hide:** that bruising lowers grade through cure, that a flower cut outside the window cannot be regraded up, or that a 42-day lead means the window is gone.
- **Deal before commitment:** the lift dialog shows acres, expected cwt or bunches, bruise risk, holding days available, fuel, the round cost and cash before → after in one block before Confirm; an unknown figure says "not published", never 0.
- **In-dialog receipt:** the lift, cure, cool and sale dialogs keep a receipt - settled grade, quantity, cellar or cooler delta, the demand update and the price - with "Do another" until dismissed.

## Progression and unlocks

- **New player:** potato harvester on a prepared field, simple cellar, one buyer.
- **Mid game:** beet defoliation timing, flower cutter and cooler, frost and holding windows.
- **Later:** coordinated windows across three specialists, long-lead repair planning, florist demand, auction.

## Failure and recovery

- "The flower cutter is bound to a corn field. This crop is not in scope." -> Choose a flower field.
- "Stones are high. Bruise risk on potatoes is elevated." -> Pick stones first or accept the dockage.
- "The holding window closes in 6 days. Frost is forecast in 8." -> Sell, cure, or move the lot.
- "The cooler is full. Flowers are warm and decay is rising." -> Make space or sell quickly.
- "Florist demand is capped at 40 bunches. The rest will not sell at full price." -> Sell the rest at a discount or hold (risking decay).
- "The defoliator's lifter broke. Parts arrive in 42 days; the beet window closes in 10." -> Hire a contractor or accept the loss.
- Every refusal keeps the field and implement selected and names the next valid action.

## Workers and automation

- The crew binding shows the specialist qualification for each implement and the shift; an unqualified operator is refused.
- A custom harvester is a dated booking with the same scope and grade gates, shown beside the owned option.
- The plan queue can stage: lift potatoes -> cure -> sort -> sell flowers -> cool -> sell.

## Accessibility and comfort

- Keyboard path: specialist card -> planner -> field -> confirm -> lot card.
- Scope, frost, cooler and demand are icon plus text with numbers.
- cwt, bunches, %, °C, days and $ with tabular figures.
- Reduced motion: grade gauges settle instantly; a frost warning does not flash.
- Bruise, tare, cure, holding window, cold chain and clamped roots have plain-language tooltips.
- The lifting planner and holding-window card fit 360 px with no horizontal overflow; depth steppers and Confirm are 44 px targets; axe reports no serious or critical violations in the lift dialog.
- Scope, frost and demand are named in words in the accessible name ("sugar beet - in scope", "frost in 8 days"), not by a coloured chip.

## Player mental model and learnability

- **Prerequisites:** some crops are harvested by specialists; roots and flowers continue to change after harvest; buyers grade and cap what they take.
- **Likely misconception:** "harvest is the end of the risk." The lot card must show that cure, cellar and cooler are still active stages with their own losses.
- **First success:** a clean potato lot that survives the cellar, or a flower bunch that sells at full grade.
- **Teaching order:** scope and depth -> stones and bruise -> holding window and frost -> cure or cool -> demand cap -> long-lead repair.
- **Safe practice:** practice mode; lots can be sorted or sold before they rot; the holding-window card previews the loss.

## Usability risks

- **A student harvests with a generic machine** - prevention: the scope chip and refusal name the crop; recovery: configure the right implement.
- **The holding window is discovered after frost** - prevention: the holding card counts down from the first lift, with the frost forecast; recovery: sell or cure in time, or accept the loss.
- **Flower grade is believed fixed at cut** - prevention: the planner shows harvest grade and the cooler decay after; recovery: sell quickly or improve cooling.
- **A long parts lead is underestimated** - prevention: the repair dialog shows lead days against the remaining window; recovery: hire a contractor.
- **The cooler picker lists a full or warm cooler as selectable and flowers are lost after the trip** - prevention: a full cooler is disabled with "full - 0 bunches free" in text and a warm one shows its temperature against decay risk; recovery: the refusal keeps the lot selected and offers sell-now or make-space.
- **The holding-window days are read as guaranteed** - prevention: the window is labelled with the frost forecast beside it and the days are an estimate, not a promise; recovery: the lot card shows the settled loss when frost hits.

## Emotional experience and pacing

- **Before:** focus and a little tension - the window is narrow and the crop is fragile.
- **During:** careful work; the satisfaction of a clean lift and a well-timed cut.
- **After:** relief at a good grade, or the honest calculation of a frosted lot.
- **Peak and ending:** the peak is a full, high-grade cellar or a sold flower bunch at full price; the ending is the specialty margin for the year. Remove frustration: long leads should be forecast, not sprung.

## Juice and feedback moments

- **Harvest completes** (level 2): the lot card lands with grade and quantity counting to settled values; reduced motion: final card; sound: a soft digger rattle, opt-in.
- **Flower bunch sold** (level 3): the bunch card moves to the florist with the grade and price; reduced motion: final sale chip; sound: a light bell, opt-in.
- **Frost warning** (level 3): the holding card turns amber with the forecast date and the affected lots; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should bruise risk be visible before lifting or learned from the lot?
- How much of the florist demand should be shown before the sale?
- Is the 42-day beet lead too punishing for a student, or exactly the point?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A wrong scope is refused before dispatch with the crop named.
- [ ] Bruise risk, holding window and frost are visible before lifting.
- [ ] The cooler's temperature and capacity reach flower decay and buyer grade.
- [ ] Florist demand caps are shown before the sale, not after.
- [ ] Long parts leads are shown against the remaining window.
- [ ] Lots, culls, repairs and sales reconcile once in the ledger.
- [ ] No raw lot id, scope code or JSON appears on a player surface; the crop is named in words and any id sits in a disclosure.
- [ ] Depth, bunch size and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The lift dialog shows the deal (expected cwt or bunches, bruise risk, holding days, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".
- [ ] The lift dialog is 360 px overflow-free and axe serious/critical clean, and scope, frost and demand read without colour.

## Core dependencies (out of scope)

- Bruise, cure, blight, frost, holding-window, flower decay and demand caps are engine models; the UI displays them.
- Scope compatibility, sugar-beet grade bands, cooler gates and florist settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
