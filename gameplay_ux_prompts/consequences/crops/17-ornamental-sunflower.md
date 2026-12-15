# Consequence audit: ornamental sunflower cut stems - gameplay UX prompt

> Adapted from `prompts/consequences/crops/17-ornamental-sunflower.md`. Focus: the Guided Farm experience of a three-cut sunflower stem season, from the hive and bloom to the cooler and the florist's demand.

## Player fantasy

You grow ornamental sunflowers for cut stems - tall, straight and heavy-headed - and every bloom is a bet on the weather and the hive. You want to feel the difference between a stand that was pollinated and watered and one that merely looked fine, and to learn that a sunflower stem in a warm bucket is already losing the sale.

## Goals

- **See the baseline:** field and zone ids, stand stage and GDD, cut counter, hive status, soil water and nitrogen, cooler occupancy, demand cap, lots with grade and vase life, opening NAV.
- **Name the trigger:** a missed hive, heat, hail or wind, skipped irrigation or nitrogen, a cut outside the bloom window, a warm hold, or an attempted oilseed conversion.
- **Feel the first effect:** stand stage, cut counter, pollination, soil, inventory, grade or demand state.
- **Watch it compound:** bloom heat and lodging loss, water and nitrogen stress, vase-life loss, the grade cascade toward cull, and missed demand - in integer bunches.
- **See it spread:** the hired hive, sclerotinia pressure from a sunflower or dry bean predecessor, adjacent fields, the shared cooler, the cutting crew, florist headroom and other held lots.
- **Find it again after the year boundary:** the three-cut counter, sclerotinia rotation history, a failed stand, cull grades, demand settlements and cooler state.
- **Act on the first warning:** frost or heat, water or nitrogen stress, an unmet hive, a closing window, a full cooler, a warm hold.
- **Recover at a real cost:** hire a hive, irrigate, fertilise, reseed, re-cool, repair the cooler, or accept cull disposal.
- **Face the buyer:** grade through `settledLotPriceCents` to `settleFloristDemand`; no bushel, test-weight or oilseed price may touch a bunch lot.
- **Reconcile:** hive, seed, labour, cooler energy, lot removal, cash, receivables and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk sunflower card (stage, GDD, cuts taken, bloom window), the hive card, the irrigation and nitrogen panel, the cooler board, the cutting crew dialog, and the florist settlement screen.
- **Manual:** the planting, hive, irrigation, cutting, `hold_flowers` and `settle_florist_demand` tool groups - brief.
- **AI cockpit:** hive status, the three-cut counter, cooler occupancy and demand headroom, with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the sunflower card: stage, GDD to the next cut, hive status, water and nitrogen, the window, cooler space.
2. **Choose** the next action: hire a hive, irrigate, fertilise, cut, hold, sell or dispose.
3. **Confirm** with hive, water, labour and energy cost, the expected stem grade, and the cooler target.
4. **See** the bunch lot grade, the vase-life countdown, and the journal line.
5. **Review** whether the stems are worth cutting now or holding one more day.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field card > Plant | Seed, date in days 121-166 | Starts the stand; late dates cut into the three windows |
| Hire hive | Field card > Hive | Hive booking | Supplies the `fs25_boosted` pollination effect |
| Irrigate / fertilise | Field card > Care | Water, 95 lb N/ac reference | Reduces stress and supports straight stems |
| Cut | Stand card > Cut | Crew, in-window | Creates a bunch lot with a harvest grade |
| Hold flowers | Cooler > Hold | Lot, `flower_cooler` | Stores at 3.5 °C / 92.5% RH and starts vase-life decay |
| Settle florist demand | Florist > Sell | Lot, demand cap | Posts cash for in-cap bunches at the earned grade |
| Dispose | Cooler > Dispose | Lot | Clears a cull lot once, with a cost |
| Build / repair cooler | Buildings > Cooler | Spec | Adds capacity or restores cooling |

- **Control specificity:** Plant's date is a bounded day picker clamped to days 121-166, showing which of the three windows a late date eats into; the hive is a select of available booking days, not a text field.
- **Picker over id:** Cut and Hold pick the stand and the stem lot by name and grade from the farm's list; `fs25_boosted`, `flower_cooler` and `hold_flowers` never appear as visible labels.
- **Bounds, units and defaults:** Water and nitrogen are bounded with lb N/ac units against the 95 reference; the cooler shows occupancy/capacity, °C and % RH; the crew picker shows qualified hands available before the cut.

## Screens and panels

- **Sunflower header:** crop, stage, GDD, cuts this year out of three, hive chip, water and nitrogen, heat and frost risk, next window.
- **Cut window card:** window open and close (5-25 of July, August, September), bloom readiness, crew hours, grade estimate, late-cut cost.
- **Hive card:** pollination strength, cost, and what the bloom set looks like without it.
- **Cooler board:** capacity against the three heavy-headed cuts, temperature and humidity, each stem lot with grade and vase life, warm-hold warnings.
- **Rotation note:** sclerotinia risk when the predecessor was sunflower or dry bean.
- **Empty state:** "No sunflowers yet. Plant in the late-spring window; a hive and a cooler make the stems worth cutting."

## Feedback and consequences

- **Before commitment:** hive, water and nitrogen cost, crew hours, cooler space, and the expected price against remaining demand.
- **After commitment:** the stem bunch count, its florist grade, the vase-life countdown, and the cash posting.
- **Warnings:** window closing, bloom not ready, hive missing, water or nitrogen stress, heat or hail, cooler full, hold too warm, vase life low, demand nearly used.
- **Never hide:** the three-cut counter, a lodged or unpollinated downgrade, a cull, a refused stem lot, or the fact that re-cooling cannot restore lost vase life.
- **Receipt in the dialog:** the florist settlement keeps its ticket on screen - stem bunches, grade, excluded culls and cash - with "Do another" to the next lot.
- **The deal before commitment:** hive cost, crew hours, cooler space and demand headroom sit beside the cut and sale confirm buttons, with the price labelled an estimate until it settles.

## Progression and unlocks

- **New player:** plant, hire a hive, cut one window in time, cool and sell.
- **Mid game:** manage three windows, pollination and cooler capacity.
- **Later:** sclerotinia-aware rotation, cooler upgrades, and a high-grade three-cut season.

## Failure and recovery

- "No hive: bloom set is thin and the stems grade lower." -> Hire a hive before the next window.
- "Heat has wilted the heads and the stems are lodged." -> Cut what is standing, or write off the window.
- "The cooler is full. The heavy heads will wilt before the next cut." -> Sell a lot, expand the cooler, or delay the cut.
- "Vase life is nearly gone. This stem lot is cull." -> Dispose, or be refused at the florist.
- "The florist's demand cap is used up for this season." -> Hold, or accept the distressed outlet.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Cutting is a crew work order with hours that scale with acres; the flower cutter needs qualified hands.
- The hive is a paid booking with a season window, not a one-off decoration.
- Cooler energy is a running cost shown on the board.
- The plan queue can stage hive -> cut -> hold -> sell, with the vase-life clock visible between steps.

## Accessibility and comfort

- Keyboard path: field list -> sunflower card -> hive -> cut -> cooler -> sale.
- Stem grades, bunch counts, temperature and vase life are text plus icon, with units.
- Heat, frost and warm-hold states are never colour alone.
- Reduced motion for the vase-life bar; no flashing when the florist cap is reached.
- Plain copy for pollination, lodging and cull, with first-use tooltips.
- Keyboard: hive -> cut -> cooler -> sale is tabbable end to end, Escape closes each dialog and focus returns to the sunflower card; the hive chip is reachable without a pointer.
- At 360 px the cooler board and hive card stack in one column with no horizontal overflow, 44 px targets on Cut, Hold, Sell and Dispose, and axe reports no serious or critical violations with the sale gate open.

## Player mental model and learnability

- **Prerequisites:** sunflowers are pollinated, cut in windows, cooled quickly and sold into a limited market; the ornamental crop is not the oilseed crop.
- **Likely misconception:** "A sunflower is a sunflower - it can be crushed like the oilseed one." The card must show the bunch grade and florist outlet, with no bushel or test-weight anywhere.
- **First success:** one hive-backed, in-window cut cooled immediately and sold at florist A.
- **Teaching order:** planting window -> hive and bloom -> cut window -> cooling -> vase life -> grade -> demand cap -> cull disposal.
- **Safe practice:** practice field with a hive and a small cooler; the oilseed confusion is corrected in the first tooltip.

## Usability risks

- **The ornamental crop is confused with the oilseed crop** - prevention: the header names "cut stems - sold by the bunch" and never shows a bushel price; recovery: the sale gate shows the florist grade and the correct outlet.
- **A missed hive looks like a cosmetic loss** - prevention: the hive card shows the expected grade gap before cutting; recovery: hire a hive and see the next cut's grade improve.
- **A warm hold looks like storage** - prevention: the cooler board shows temperature and vase life continuously; recovery: re-cool or sell at the true grade.
- **A cull stem is expected to pass as a short-stemmed A** - prevention: the persisted stem grade follows the lot from cut to sale; recovery: disposal clears the lot with its cost shown.
- **Hire hive is disabled with an invisible reason** - prevention: the Hive control explains "no hive booked for this window" with its cost and next booking day; recovery: the offer names the hive action and the grade gap it would close.
- **The grade estimate is read as the sale price** - prevention: the estimate carries an "(estimate)" label and a dotted underline distinct from the settled ticket; recovery: the ticket shows the settled grade and cash after `settledLotPriceCents`.

## Emotional experience and pacing

- **Before:** sunny optimism at planting.
- **During:** watchful, weather-sensitive work - a big bloom is also a fragile one.
- **After:** satisfaction at a straight, high-grade stem; a sharp lesson at a lodged crop.
- **Peak and ending:** the first florist settlement is the peak; the last window closing is the ending. Remove the feeling that the crop failed for invisible reasons.

## Juice and feedback moments

- **Heads turn to face the sun** (level 2): the stand card brightens as the bloom stage opens; reduced motion: static bloom card; sound: none.
- **Heavy heads enter the cooler** (level 2): the stem bunch count settles and the vase-life bar starts; reduced motion: static bar; sound: a soft cooler hum, opt-in.
- **Florist settlement** (level 3): the stem grade, bunch count and cash land on one ticket; reduced motion: final ticket; sound: a light chime, opt-in.
- **Lodging warning** (level 2): the stand card tilts and names the wind risk; reduced motion: static amber card; sound: one low note, opt-in.

## Open questions

- Should the hive be a one-time season purchase or a per-cut cost?
- How visible should sclerotinia rotation risk be before the next planting?
- Is the three-cut rhythm short enough to teach, or does it need a second season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All three cut windows are gated; a cut outside the window is rejected or priced.
- [ ] Pollination, water and nitrogen stress reach the stem grade.
- [ ] No screen shows a bushel, test weight or oilseed price for this crop.
- [ ] A cull stem lot is refused at every outlet and disposes once.
- [ ] The three-cut counter, sclerotinia history, cull grades and demand settlements survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `fs25_boosted` and `hold_flowers` stay in a title.
- [ ] Plant's date is bounded to days 121-166 with a default inside a window; water, nitrogen, temperature and vase life carry units, and the price is an estimate until settled.
- [ ] The cut and sale dialogs show window state, cooler space and demand headroom beside the choice, and end in an in-dialog receipt.
- [ ] The hive control, when disabled, states why in text; a test names the visible reason.
- [ ] At 360 px there is no horizontal overflow, and axe is clean of serious or critical violations with the sale gate open.

## Core dependencies (out of scope)

- The 720 °C·d per-cut cycle, bloom, flower-quality and vase-life models are engine calibration; the UI displays them.
- The `fs25_boosted` hive response, sclerotinia host groups and cooler capacity are engine truth.
- Florist A/B/C/cull grades, the demand cap and settlement are engine and catalog truth; the UI never recomputes them.
