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
| Arrange hives | Pollination card → Hives | Provider picker, hive count stepper (bounded), placement option | Cost per hive, total cost and expected seed-set boost shown together before confirming |
| Set dryer temperature | Bin / Dryer → Air temperature | Slider with a safe band, a hard ceiling and a default below it | Drying time, fuel cost and self-heating risk update live |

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
- The hive action ends in a receipt: hives booked, cost, provider, placement and the expected seed-set boost, with "Hire hives elsewhere" beside "Done".
- The hive deal keeps cost and benefit on one line before commitment - hive count × cost against expected extra pounds and their value at the current ¢/lb - and marks the boost as an estimate until the season review settles it.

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
- The hive stepper is keyboard operable with arrow keys, the cost and boost figures are a live region, and Escape returns focus to the Pollination card without booking anything.
- At 360 px the pollination card and lot card keep "¢/lb" next to every price instead of wrapping it away, with no horizontal overflow and 44 px steppers.

## Player mental model and learnability

- **Prerequisites:** the student has grown an oilseed or a pollinated crop and knows a lot is sold by grade and moisture.
- **Likely misconception:** sunflowers sell like grain by the bushel. The lot card and market desk keep "pounds × ¢/lb" visible from yield estimate to settlement.
- **First success:** rent one hive at flowering, see the expected seed-set boost priced against the hive cost, then sell a lot by the pound.
- **Teaching order:** pounds not bushels, pollination and hives, the two-year break and shared Sclerotinia risk with dry beans, drying and storage, the oil contract.
- **Safe practice:** the hive preview shows cost and expected pounds before commitment, and the season review checks whether the boost paid for itself.

## Usability risks

- **Spraying during bloom beside hives** - prevention: the bee-hazard warning appears before confirmation; recovery: a pollination-impact journal line explains the loss.
- **Storing damp sunflower like grain** - prevention: the bin card leads with the oilseed self-heating warning; recovery: it recommends drying, aeration or immediate sale with discounts.
- **Assuming the oil premium is banked** - prevention: the contract card lists its quality gates; recovery: a rejection shows the reason and the spot fallback together.
- **Reading a bushel number that isn't there** - prevention: every quantity is in pounds, with a settings-only approximate bushel equivalent; recovery: the lot card repeats "price is per pound".
- **A hive provider shown as available but disabled at booking** - prevention: unavailable providers stay in the picker grouped with the reason (off-season, booked, too far) and the default skips them; recovery: the card offers the next provider or a later date.
- **The pollination boost read as guaranteed pounds** - prevention: the boost is labelled an estimate with its range, and the season review is where it becomes a real number; recovery: the review says plainly whether it paid for itself.

## Emotional experience and pacing

- **Before:** the visual pleasure of a flowering field.
- **During:** busy, hands-on decisions - hives, bloom spray timing, harvest settings.
- **After:** satisfaction at a heavy lot, or a sharp lesson about a damp bin.
- **Peak and ending:** the pollination card at full bloom is the peak; the oil-contract settlement is the ending. Remove the feeling that hives are a decorative purchase.

## Juice and feedback moments

- **Hives arrive** (level 2): bees drift across the head sprites and the expected seed-set number rises; reduced motion: a hive icon and the number; sound: opt-in soft buzz.
- **Harvest pounds count** (level 3): the lot counter rolls up in pounds and the moisture settles; reduced motion: final values highlighted; sound: opt-in rustle.
- **Bin self-heating** (level 2): the temperature line climbs in amber; reduced motion: static number; sound: none.

## Open questions

- Is "¢/lb" legible to a student who has only sold in bushels, or does it need a worked example?
- How strong should the pollination boost feel before hives become a no-brainer purchase?
- Does the shared Sclerotinia risk with dry beans actually change a plan decision, or is it trivia?

## Acceptance criteria

- [ ] A student can explain why sunflowers are priced by weight and not by bushel.
- [ ] The hive cost and pollination boost appear together before commitment and in the season review.
- [ ] A bloom-time spray beside hives produces a clear warning and a consequence.
- [ ] The shared Sclerotinia risk with dry beans appears in the rotation decision.
- [ ] A damp sunflower lot visibly self-heats and loses value.
- [ ] Specialty oil settlement only pays the premium when its quality gates are met.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or provider id appears on a player surface; hive providers are chosen by name.
- [ ] Hive count is bounded and defaulted, and every price carries its unit in pounds and ¢/lb from preview to settlement.
- [ ] The hive cost and the estimated boost are shown together before commitment, with the boost marked as an estimate.
- [ ] The hive booking ends in a receipt, and a missing moisture or test-weight value reads "not published", never zero.
- [ ] The pollination and lot cards are axe-clean, keyboard complete and overflow-free at 360 px.
- [ ] A test names the behaviour: the hive preview prices the expected boost against the hive cost and the receipt repeats both.

## Core dependencies (out of scope)

- The pollination boost model and hive-density response.
- The pound-based oilseed profile and self-heating storage model.
- The shared pathogen pressure between sunflower and dry bean.
- Specialty oil contract terms and market pricing.
