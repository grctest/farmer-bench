# Consequence audit: annual cut flowers - gameplay UX prompt

> Adapted from `prompts/consequences/crops/16-cut-flowers.md`. Focus: the Guided Farm experience of a four-cut flower season, from pollination and water to the cooler, vase life and the florist's demand.

## Player fantasy

You grow cut flowers for the florist trade, and your crop is a clock: four cuts, each with a window, each bunch cooling fast or losing value by the hour. You want to feel the season as a rhythm of bloom, cutting and cooling - and to understand that a warm hold or a missed pollination turns a premium bunch into cull before the buyer ever sees it.

## Goals

- **See the baseline:** field and zone ids, stand stage and GDD, cut counter, pollination status, soil water and nitrogen, cooler occupancy, florist demand cap, lots with grade and vase life, opening NAV.
- **Name the trigger:** late planting, skipped irrigation or nitrogen, an unmet hive, a cut before or after the window, a warm or dry hold, an overloaded cooler, or a buyer bypass.
- **Feel the first effect:** stand stage, cut counter, pollination, soil, inventory, flower grade, vase life or demand state.
- **Watch it compound:** per-cut GDD lag, water and nitrogen stress, vase-life loss, turgor and damage, the grade cascade toward cull, and missed demand - in integer bunches.
- **See it spread:** the bee and hive, neighbouring fields sharing rotation pressure, cooler capacity, the cutting crew, florist headroom and other lots in the same hold.
- **Find it again after the year boundary:** cut counter, rotation history, failed stand, cull grade, demand settlements and cooler state.
- **Act on the first warning:** frost, water or nitrogen stress, failed pollination, a closing cut window, a full cooler, a warm hold, falling vase life.
- **Recover at a real cost:** irrigate, fertilise, add a hive, reseed, re-cool, build or repair the cooler, or accept cull disposal.
- **Face the buyer:** grade through `settledLotPriceCents` to `settleFloristDemand`, including the demand cap and cull exclusion; no caller label lifts a cull bunch.
- **Reconcile:** seed, water, labour, cooler energy, lot removal, cash, receivables and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk flower card (stage, GDD, cuts taken, bloom window), the pollination card, the irrigation and nitrogen panel, the cooler board (occupancy, temperature, vase life), the cutting crew dialog, and the florist settlement screen.
- **Manual:** the planting, irrigation, cutting, `hold_flowers` and `settle_florist_demand` tool groups - brief.
- **AI cockpit:** the four-cut counter, cooler occupancy and demand headroom, with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the flower card: stage, GDD to the next cut, pollination, water and nitrogen, the window, cooler space.
2. **Choose** the next action: irrigate, fertilise, hire a hive, cut, hold, sell or dispose.
3. **Confirm** with labour, water and energy cost, the expected grade, and the cooler target.
4. **See** the bunch lot grade, the vase-life countdown, and the journal line.
5. **Review** whether to sell into demand now or hold and risk the grade.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field card > Plant | Seed, date in days 91-140 | Starts the stand; late dates lower yield |
| Irrigate / fertilise | Field card > Care | Water, 130 lb N/ac reference | Reduces stress; supports stem and bloom |
| Hire hive | Field card > Hive | Hive booking | Improves the light pollination effect |
| Cut | Stand card > Cut | Crew, in-window | Creates a bunch lot with a harvest grade |
| Hold flowers | Cooler > Hold | Lot, `flower_cooler` | Stores at 3.5 °C / 92.5% RH and starts vase-life decay |
| Settle florist demand | Florist > Sell | Lot, demand cap | Posts cash for in-cap bunches at the earned grade |
| Dispose | Cooler > Dispose | Lot | Clears a cull lot once, with a cost |
| Build / repair cooler | Buildings > Cooler | Spec | Adds capacity or restores cooling |

- **Control specificity:** Plant's date is a bounded day picker clamped to days 91-140 with the yield loss at late dates shown as it moves; Hold is a shelf picker with live temperature and occupancy, not a free-text cooler name.
- **Picker over id:** Cut and Hold choose the stand and the bunch lot by name and grade from the farm's own list; `flower_cooler` and `hold_flowers` appear in a title at most.
- **Bounds, units and defaults:** Water and nitrogen are bounded numbers with lb N/ac units against the 130 reference; the cooler shows occupancy out of capacity, °C and % RH; the hive booking defaults to the next free day.

## Screens and panels

- **Flower header:** crop, stage, GDD, cuts this year out of four, pollination chip, water and nitrogen, frost risk, next window.
- **Cut window card:** window open and close, bloom readiness, crew hours, grade estimate, and the cost of cutting late.
- **Cooler board:** capacity against the season's four cuts, temperature and humidity, each bunch lot with grade and vase life, and a warm-hold warning per shelf.
- **Demand panel:** florist cap in bunches, headroom used, this season's settlements, and the cull exclusion.
- **Sale gate:** grade, demand headroom, price estimate, refusal reason and the dispose action.
- **Empty state:** "No flowers yet. Plant in the spring window; a cooler and a florist outlet make the bunches worth cutting."

## Feedback and consequences

- **Before commitment:** water, nitrogen and hive cost, crew hours, cooler space, and the expected price against remaining demand.
- **After commitment:** the bunch count for this cut, its florist grade, the vase-life countdown, and the cash posting.
- **Warnings:** window closing, bloom not ready, low pollination, water or nitrogen stress, cooler full, hold too warm, vase life low, demand nearly used.
- **Never hide:** the cut counter, a grade downgrade, a cull, a refused bunch lot, or the fact that re-cooling cannot restore lost vase life.
- **Receipt in the dialog:** the settlement ticket stays in the dialog after the sale - bunches in-cap, excluded culls, grade and cash - with "Do another" to the next lot, rather than vanishing into a toast.
- **The deal before commitment:** before a cut or a sale, the window state, crew hours, cooler space, demand headroom and the estimated price sit beside the confirm button, with the price marked as an estimate until `settledLotPriceCents` settles it.

## Progression and unlocks

- **New player:** plant, cut one window in time, cool the bunches and sell within demand.
- **Mid game:** manage four windows, pollination and cooler capacity.
- **Later:** demand planning, cooler upgrades, and a full four-cut season with high grades.

## Failure and recovery

- "The hive was not working. Bloom set is thin and the grade is lower." -> Add a hive before the next cut.
- "The cut window closes tomorrow. The stems are ready but the crew is busy." -> Cut with whatever crew is available, or accept the loss.
- "The cooler is full. The next cut has nowhere to go." -> Sell a lot, expand the cooler, or delay the cut.
- "Vase life is nearly gone. This lot is cull." -> Dispose, or try the florist and be refused.
- "The florist's demand cap is used up for this season." -> Hold, or accept the distressed outlet.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Cutting is a crew work order; the flower cutter needs qualified hands and hours scale with acres.
- Cooler energy is a running cost shown on the board, not a hidden fee.
- The plan queue can stage cut -> hold -> sell, with the vase-life clock visible between steps.

## Accessibility and comfort

- Keyboard path: field list -> flower card -> cut -> cooler -> sale.
- Grades, bunch counts, temperature and vase life are text plus icon, with units.
- The cooler's warm-hold state is never colour alone.
- Reduced motion for the vase-life bar; no flashing when the florist cap is reached.
- Plain copy for turgor, cull and demand cap, with first-use tooltips.
- Keyboard: the cut -> cooler -> sale path is fully tabbable, with focus returning to the flower card after each dialog and Escape closing the cooler with a discard guard when a lot is selected.
- At 360 px the cooler board becomes one column per shelf with no horizontal overflow; the grade chip, vase-life bar and Sell/Dispose buttons stay 44 px targets, and axe reports no serious or critical violations with the sale gate open.

## Player mental model and learnability

- **Prerequisites:** flowers are cut in windows, cooled quickly, and sold into a limited market; pollination affects seed and bloom quality.
- **Likely misconception:** "More cuts always means more money." The card must show that a cut outside the window or with poor pollination lowers grade and may not fit demand.
- **First success:** one in-window cut, cooled immediately, sold at florist A within demand.
- **Teaching order:** planting window -> bloom and cut window -> pollination and water -> cooling -> vase life -> grade -> demand cap -> cull disposal.
- **Safe practice:** practice field with a small cooler; a cut can be held again, and a sale is previewed before settling.

## Usability risks

- **A warm hold looks like storage** - prevention: the cooler board shows temperature, humidity and the vase-life countdown at all times; recovery: re-cool immediately or sell at the true grade.
- **Demand is assumed infinite** - prevention: the demand panel shows remaining bunches before the sale; recovery: hold or use another outlet.
- **A cull bunch is expected to sell at the florist** - prevention: the grade chip reads `cull` and the sale gate excludes it from demand; recovery: dispose once and watch the lot leave inventory.
- **The grade is trusted from the caller's label** - prevention: the lot card shows the persisted grade from the engine; recovery: the settlement ticket repeats it.
- **A cut is disabled with an invisible reason** - prevention: the Cut button keeps its place when the window is shut or the cooler is full, with the reason and the next open day written under it; recovery: the message names the enabling action (sell a lot, expand the cooler, wait for the window).
- **Vase life is missing and read as fine** - prevention: an unmeasured vase-life state reads "not yet measured", never a full green bar; recovery: the lot card shows the last measurement day.
- **The lot drawer traps the player on a phone** - prevention: the drawer is a bottom sheet with a Close button, Escape and focus return to the cooler shelf; recovery: the selected lot stays highlighted after closing.

## Emotional experience and pacing

- **Before:** anticipation as the first buds colour.
- **During:** brisk, timed work through each cut and the cool room.
- **After:** pride at a high-grade bunch; a sharp lesson at a cull.
- **Peak and ending:** the first florist settlement is the peak; the last window closing is the ending. Remove the feeling that the flowers spoiled without warning.

## Juice and feedback moments

- **First bloom** (level 2): the stand card opens into colour and the cut window lights; reduced motion: static bloom card; sound: none.
- **Cut bunches enter the cooler** (level 2): the cut's bunch count settles and its vase-life bar starts; reduced motion: static bar; sound: a soft cooler hum, opt-in.
- **Florist settlement** (level 3): the four-cut tally, the grade and the cash land on one ticket; reduced motion: final ticket; sound: a light chime, opt-in.
- **Cull disposal** (level 1): the lot clears and the disposal cost posts; reduced motion: static line; sound: none.

## Open questions

- Should vase life be a number, a band, or a colour with words?
- How much demand cap should a new player have before the florist becomes a real constraint?
- Is the four-cut season too long for a first experience, or exactly the right rhythm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four cut windows are gated; a cut outside the window is rejected or priced.
- [ ] Pollination, water and nitrogen stress reach the grade, not just the display.
- [ ] The cooler temperature, capacity and vase life are visible before a sale.
- [ ] A cull bunch lot is refused at every outlet and disposes once.
- [ ] The four-cut counter, cull grades and florist demand settlements survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `hold_flowers` and `settle_florist_demand` live only in a title.
- [ ] Plant's date is bounded to days 91-140 and defaulted inside the window; water, nitrogen, temperature and vase life are unit-labelled, and the price is marked as an estimate until it settles.
- [ ] The sale gate shows demand headroom, the cooler hold and the grade next to the choice before the sale is confirmed.
- [ ] The settlement ends in an in-dialog receipt with the excluded culls and the cash line.
- [ ] A disabled Cut or Sell names its reason in text; a test names the reason and the next action.
- [ ] At 360 px the cooler board has no horizontal overflow and axe is clean of serious or critical violations with the sale gate open.

## Core dependencies (out of scope)

- The 650 °C·d per-cut cycle, bloom, flower-quality and vase-life models are engine calibration; the UI displays them.
- Cooler capacity and the demand cap are engine truth.
- Florist A/B/C/cull grades, the demand cap and settlement are engine and catalog truth; the UI never recomputes them.
