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

## Acceptance criteria

- [ ] A student can explain what the legume credit is and where it went after one soybean season.
- [ ] The planting dialog shows low starter N, the credit and the pollination flag before commitment.
- [ ] Shatter and moisture losses appear as bushels and dollars on the harvest and sale screens.
- [ ] A specialty soybean lot only earns its premium after its identity gates are shown as met.
- [ ] Consecutive soybean plantings visibly raise pathogen pressure.
- [ ] The next season's field plan displays the carried N credit.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The actual nitrogen-credit accounting, rotation quality bonus and pathogen pressure in the engine.
- Pollination modeling for a light-dependent crop.
- The calibrated drydown/equilibrium-moisture model and the 60 lb/bu oilseed profile.
- Specialty buyer terms and protein/oil thresholds in the catalog.
- The market price simulation.
