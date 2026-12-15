# Soybeans - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-03-soybean.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the rotation click: soybeans are both a cash crop and a gift to next year's corn, and the best players learn to read that credit instead of treating it as a free number.

## Goals

- Teach the legume idea concretely: soybeans leave nitrogen and a quality bonus for the next crop, and the UI shows that credit where it is earned and where it is spent.
- Make the light pollination dependence legible at flowering without turning it into a hidden penalty.
- Show the soybean-specific harvest dangers: late shatter, wet-autumn sprouting and cracked seed.
- Make the 70 bu/ac ceiling and the high 1,150¢/bu price feel like a different economic shape from corn.
- Reward the player who rotates well and punish the player who plants soybean after soybean.

## Where it appears

- **Guided Farm:** the spring plan board rotation suggestion, the Field card at flowering and harvest, the Today card for a shatter-risk day, the Market desk for food-grade and high-oleic channels.
- **Manual:** the Crop guide, the rotation-memory panel, the Field drawer and the action palette for plant, inoculate, scout, spray, harvest, store and sell.
- **AI cockpit:** a Soybean job card showing stand stage, pollination status, the N-credit ledger line and the model's rotation reasoning.

## Core loop

1. **Notice.** The rotation planner points out that corn follows soybean well, or the Field card shows a soybean stand entering pod fill.
2. **Choose.** The player picks a field, a variety and whether to chase a commodity lot or a food-grade/high-oleic contract.
3. **Confirm.** The planting dialog previews the low starter N, the legume credit, the pollination flag and the 60 lb/bu profile.
4. **See.** Flowering shows a pollination note; harvest shows shatter risk and moisture; the lot card shows the N credit carried to next season.
5. **Do next.** The player harvests carefully, stores dry, chooses between the elevator and the specialty buyer, and plans the following crop around the credit.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the soybean guide | Records → Crops → Soybeans | none | Window, stages, legume-credit explainer, channel list |
| Plan a rotation | Spring plan board → Rotation view | Two or three crops, field | Rotation bonus and pathogen-pressure preview |
| Plant | Field card → Plant | Field, variety, population, inoculant | Work order queued with the May 10 – Jun 25 window |
| Scout | Field card → Scout | Field | Stand, disease, pod-fill and pollination report |
| Spray | Field card → Spray | Product, rate, timing | Bee-hazard note at flowering and PHI/REI window |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Shatter-loss and drydown preview |
| Store | Storage tab → Bin | Bin, target moisture | Safe-storage band and spoilage clock |
| Sell | Market desk → Soybeans | Channel, lot | Grade, shrink, protein/oil gates and net check |
| Pick a variety and channel | Planting dialog → Variety / Market | Variety picker grouped by maturity, then commodity or food-grade intent | The chosen variety's expected protein/oil shows beside the channel it fits |
| Set population and inoculant | Planting dialog → Population / Inoculant | Population in seeds/ac (bounded, defaulted), inoculant on/off with a one-line why | Review shows the starter-N plan and the inoculant choice in words |

## Screens and panels

- **Soybean crop guide.** Season ribbon, a legume-credit explainer with a simple "this year → next year" diagram, a pollination note, and a harvest-loss warning for late-season shatter.
- **Rotation memory panel.** A before/after card: "Soybeans here last year → +2% quality and 40 lb/ac N credit for the next crop; soybeans again → pathogen pressure up." Uses the same visual language everywhere rotation is mentioned.
- **Field card.** Stage timeline, stand count, pollination chip at flowering, water/nitrogen stress, disease pressure and a shatter-risk chip once pods are mature.
- **Harvest readiness panel.** Moisture against the 13% market band and 11–13% storage band, an 18% severe-moisture warning, the 0.5 bu/ac shatter warning for a late harvest, and a drydown forecast.
- **Lot card.** Test weight (60 lb/bu), moisture, grade, cracked-seed dockage, protein/oil where a specialty channel cares, and the carried N credit.
- **Market desk.** Commodity channels beside a food-grade/high-oleic card with its identity gates, premium and required thresholds.
- **Empty states.** "No soybeans yet" offers a short "why rotate?" lesson.

## Feedback and consequences

- At planting: low starter N is shown as intentional, with the legume credit as a separate ledger preview, not as a missing fertilizer line.
- At flowering: a pollination note explains the light dependence and warns about spraying with hives nearby.
- At harvest: shatter loss, cracked seed and moisture discounts appear as bushels and dollars.
- After the sale: the N-credit line appears in next season's field plan so the student can see the rotation payoff.
- Planting soybean after soybean shows increased pathogen pressure with a cause and a suggested break crop.
- The planting dialog ends in a receipt: variety, acres, seed cost, the low starter-N line marked intentional, the legume credit preview and the round spent, with "Plant another field" beside "Done".
- The deal block before Review puts current state next to the choice: cash before and after, starter N versus the corn benchmark, and the carried N credit shown as next-season value, clearly separate from this season's cash.

## Progression and unlocks

- Soybean is a starter rotation partner beside corn.
- Inoculant and the legume-credit detail unlock after the first rotation lesson.
- Food-grade and high-oleic contracts unlock after a buyer relationship or a food-hub delivery.
- The late-autumn EMC/drydown helper unlocks after the first wet soybean harvest.

## Failure and recovery

- **Late harvest with shatter:** the card shows the lost bushels and offers "harvest now" versus "wait for a better price" with both risks.
- **Wet or sprouted lot:** the lot card shows the discount, the drying option and the feed diversion path.
- **Failed specialty contract:** the reason (protein, oil, off-type, cleanout) and the fallback spot sale are shown together.
- **Untrafficable field or broken combine:** the work order rolls back with no charge and a next valid action.
- **Wrong spray timing at flowering:** a warning before confirmation; after the fact, a pollination-impact journal line.

## Workers and automation

- The harvest crew preset includes the combine, header, truck and operator; the pooled soybean/corn harvest calendar shows conflicts.
- Automation rules can remind the player at flowering and at the shatter-risk threshold.
- The AI cockpit can run a "rotation plan" job that proposes a two-year field plan and explains the credit.

## Accessibility and comfort

- The rotation diagram has a text equivalent and is readable by a screen reader.
- Pollination and shatter warnings pair color with icon and wording.
- Tables of channels sort by net price and announce the unit for every number.
- Reduced motion turns the rotation diagram into a static before/after card.
- The N-credit ledger line is keyboard reachable from the Field card, announces "40 lb/ac nitrogen credit, next season" as one sentence, and never relies on the green arrow alone to say the credit is positive.
- The planting dialog and rotation panel fit 360 px without horizontal overflow: the two-year diagram stacks vertically with this-year and next-year labelled, and stepper buttons are 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has planted corn, can read a rotation view, and knows a lot card carries moisture and grade.
- **Likely misconception:** the legume credit is free nitrogen now. The rotation memory panel shows it as a next-crop credit, with "+2% quality and 40 lb/ac N" drawn as "this year → next year".
- **First success:** plant soybeans after corn, see the low starter N explained as intentional, and find the N-credit line in next season's field plan after the sale.
- **Teaching order:** what a legume does, low starter N, the carried credit, pollination at flowering, harvest moisture and shatter, specialty channels, rotation pressure.
- **Safe practice:** the "why rotate?" lesson on the empty state and the rotation preview let the student try a two-year plan before committing seed.

## Usability risks

- **Reading low starter N as a missing fertilizer line** - prevention: the planting dialog labels it intentional and previews the credit separately; recovery: the guide's legume explainer opens from the same line.
- **Spraying at flowering with hives nearby** - prevention: the bee-hazard note appears before confirmation; recovery: a pollination-impact journal line explains any loss.
- **Harvesting past the shatter threshold** - prevention: the 0.5 bu/ac shatter warning sits on the harvest panel; recovery: "harvest now" versus "wait for price" show both risks.
- **Assuming a specialty premium is banked** - prevention: the food-grade card lists protein, oil and cleanout gates; recovery: a failed contract shows the reason and the spot fallback together.
- **Reading the N credit as cash this season** - prevention: the credit preview is labelled "next season" and kept out of the cash-after line; recovery: the season review shows where it landed in the next field plan.
- **A missing moisture or protein reading treated as zero** - prevention: an unpublished value reads "not published" on the lot card, never 0% or a dash; recovery: the market desk explains which channels need it and what to do meanwhile.

## Emotional experience and pacing

- **Before:** the satisfying puzzle of "what follows what?".
- **During:** quiet attention at flowering, then a tightening decision as pods mature and the weather turns wet.
- **After:** the click of seeing the credit land in next season's plan - the rotation promise kept.
- **Peak and ending:** the lot card carrying the N credit is the peak; next spring's rotation view is the ending. Remove the feeling that soybean is just "corn's cheap cousin".

## Juice and feedback moments

- **Rotation diagram** (level 2): the "this year → next year" arrow draws the credit from the soybean field to the corn field; reduced motion: static before/after card; sound: none.
- **Pollination chip** (level 1): the chip appears at flowering with a short note; reduced motion: same; sound: none.
- **N-credit carried** (level 3): after the sale the credit line slots into next season's plan with a small ledger roll; reduced motion: the number appears highlighted; sound: opt-in soft chime.

## Open questions

- Is the 40 lb/ac N credit legible as a number, or does it need a "bags of fertilizer saved" translation?
- Does the shatter warning arrive early enough to be a decision rather than a post-mortem?
- How many soybean-after-soybean seasons before pathogen pressure visibly hurts a student who ignores the hint?

## Acceptance criteria

- [ ] A student can explain what the legume credit is and where it went after one soybean season.
- [ ] The planting dialog shows low starter N, the credit and the pollination flag before commitment.
- [ ] Shatter and moisture losses appear as bushels and dollars on the harvest and sale screens.
- [ ] A specialty soybean lot only earns its premium after its identity gates are shown as met.
- [ ] Consecutive soybean plantings visibly raise pathogen pressure.
- [ ] The next season's field plan displays the carried N credit.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or field/lot id appears on a player surface; the rotation panel and lot card use named fields and lots.
- [ ] Population is bounded and unit-labelled (seeds/ac), and the inoculant choice is defaulted with a visible reason rather than silently on.
- [ ] The planting dialog shows low starter N as intentional next to the credit preview, and the credit is labelled "next season" so it is never read as this season's cash.
- [ ] The action ends in a receipt with the credit line, and the N-credit moment is announced as text, not only as a green arrow.
- [ ] A test names the behaviour: after a soybean sale, next season's field plan shows the carried N credit (and a missing value shows as "not published", not zero).

## Core dependencies (out of scope)

- The actual nitrogen-credit accounting, rotation quality bonus and pathogen pressure in the engine.
- Pollination modeling for a light-dependent crop.
- The calibrated drydown/equilibrium-moisture model and the 60 lb/bu oilseed profile.
- Specialty buyer terms and protein/oil thresholds in the catalog.
- The market price simulation.
