# Sunflowers - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-07-sunflower.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the buzz of a flowering sunflower field: rent a hive, watch seed set improve, then bring in a heavy crop that is sold by weight and stored carefully because damp oilseed can heat itself.

## Goals

- Teach that sunflowers are sold in pounds, not bushels, and keep that unit honest from yield estimate to settlement.
- Make pollination a real, visible decision: hives cost money and change seed set.
- Show the two-year rotation and the shared Sclerotinia risk with dry beans.
- Make oilseed storage feel different: damp sunflower self-heats fast.
- Cover the full loop from planting through a specialty oil contract.

## Where it appears

- **Guided Farm:** the plan board on a frost-free field, the flowering pollination card, the Harvest banner and the Market desk's oil contract.
- **Manual:** the Crop guide, the hive arrangement action, the Field drawer and the action palette for plant, arrange hive, scout, spray, harvest, store and sell.
- **AI cockpit:** a Sunflower job card with pollination status, pounds-based yield and the model's hive and harvest decisions.

## Core loop

1. **Notice.** The plan board offers sunflowers, and the Field card flags flowering in a few days.
2. **Choose.** The player decides whether to rent a hive, picks a field with a two-year break, and chooses a commodity or specialty oil path.
3. **Confirm.** The planting dialog shows seeds/ac, expected pounds, cost and the hive option.
4. **See.** At flowering the pollination card shows hive density and the expected boost; the harvest shows pounds and moisture.
5. **Do next.** The player harvests, dries carefully, stores dry and sells by the pound.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the sunflower guide | Records → Crops → Sunflowers | none | Window, pound-based units, pollination and rotation notes |
| Plant | Field card → Plant | Field, population, depth | Work order queued with the May 1 – Jun 15 window |
| Arrange hive | Field card → Pollination | Provider, hive count, placement | Cost and expected seed-set boost preview |
| Scout | Field card → Scout | Field | Pollination, disease, pest and stand report |
| Spray | Field card → Spray | Product, rate, timing | Bee-hazard warning at flowering |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Pound yield and moisture preview |
| Dry and store | Storage tab → Bin / Dryer | Bin, batch, target moisture | Self-heating risk and drying cost |
| Sell | Market desk → Sunflowers | Channel, lot | Pounds × ¢/lb settlement and oil-contract gates |

## Screens and panels

- **Sunflower crop guide.** A pound-based unit card ("Yield is measured in lb/ac; price in ¢/lb"), a pollination explainer and a rotation card that names the shared Sclerotinia risk with dry beans.
- **Pollination card.** Hive availability, cost, placement advice, expected seed-set change and a warning if a spray is planned during bloom.
- **Field card.** Stage timeline including head development, pollination status, water/nitrogen stress, disease pressure and a rotation-history chip.
- **Harvest panel.** Moisture against the 8–10% safe band, a 15% severe gate, expected pounds and a header check.
- **Bin card.** Oilseed-specific self-heating warning, moisture, temperature, days held and aeration status.
- **Lot card.** Pounds, test-weight basis, moisture, grade and a "price is per pound" line.
- **Market desk.** Commodity channels beside the specialty oil contract with its quality gates and premium.
- **Empty state.** "No sunflowers yet" offers a "pollination matters" lesson.

## Feedback and consequences

- The hive cost and the pollination boost are shown together before the player commits, and the season review reports whether the boost paid for itself.
- Every quantity is in pounds with the unit visible; a bushel conversion never appears silently.
- A bloom-time insecticide spray shows a bee-hazard warning before confirmation and a pollination-impact journal line after.
- A sunflower-after-sunflower or sunflower-after-dry-bean plan shows the shared pathogen pressure with a cause.
- Damp storage shows a fast-rising self-heating meter and a clear recommendation.

## Progression and unlocks

- Sunflowers unlock after the first oilseed or pollination lesson.
- The hive arrangement action unlocks with the pollination tutorial.
- The specialty oil contract unlocks after a buyer relationship.
- Advanced players can compare hive densities on split fields.

## Failure and recovery

- **No hives at flowering:** the card shows the missed boost and offers a late hive if the window allows.
- **Spray during bloom:** warning before; after the fact, a pollination-loss explanation.
- **Damp bin:** the bin card recommends drying, aeration or immediate sale with discounts.
- **Failed oil contract:** the reason and the spot fallback are shown together.
- **Header mismatch or untrafficable field:** rollback with no charge and a next valid action.

## Workers and automation

- The hive provider appears as a contractor with a cost and a lead time.
- Harvest shares the combine crew with corn and sorghum; the scheduler shows conflicts.
- Automation rules can alert at flowering and at a bin temperature threshold.
- The AI cockpit can run a "hive or no hive" job comparing cost and expected pounds.

## Accessibility and comfort

- Pound and cent units are always spoken and displayed; a settings toggle can show an approximate bushel equivalent for learners.
- The pollination card and charts have text alternatives.
- Bee-hazard warnings pair icon, text and color.
- Tables sort by net dollars and announce units.

## Acceptance criteria

- [ ] A student can explain why sunflowers are priced by weight and not by bushel.
- [ ] The hive cost and pollination boost appear together before commitment and in the season review.
- [ ] A bloom-time spray beside hives produces a clear warning and a consequence.
- [ ] The shared Sclerotinia risk with dry beans appears in the rotation decision.
- [ ] A damp sunflower lot visibly self-heats and loses value.
- [ ] Specialty oil settlement only pays the premium when its quality gates are met.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The pollination boost model and hive-density response.
- The pound-based oilseed profile and self-heating storage model.
- The shared pathogen pressure between sunflower and dry bean.
- Specialty oil contract terms and market pricing.
