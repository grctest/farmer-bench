# Oats - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-05-oats.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the satisfaction of a scrappy, forgiving early-spring crop: get it in the ground early, watch the low test weight flow through every number, and decide whether to sell it as feed or hold for a food-grade buyer.

## Goals

- Teach that oats are seeded in bushels per acre, not seeds per acre, and that the 32 lb/bu test weight touches the moisture model, the lot accounting and the price.
- Make the early planting window a real opportunity and a real frost risk.
- Give the nurse-crop option a visible purpose and a visible trade-off.
- Show the mould/high-airflow storage story so a damp lot is dangerous in an understandable way.
- Distinguish feed-grade from food-grade oats at sale.

## Where it appears

- **Guided Farm:** the early-spring plan board ("Oats: first in the ground"), the Today card for a frost warning, the Field card, and the Market desk's feed/food split.
- **Manual:** the Crop guide, the seed calculator, the nurse-crop picker, the Field drawer and the action palette for plant, scout, harvest, store and sell.
- **AI cockpit:** an Oats job card with the seed-rate conversion, stage timeline and the model's grading and channel decisions.

## Core loop

1. **Notice.** Early spring: the plan board highlights oats as the first crop that can be planted, and the weather strip shows a frost risk.
2. **Choose.** The player picks a field, a seed rate and whether to use oats as a nurse crop.
3. **Confirm.** The planting dialog shows the bu/ac conversion to seeds and bags, the frost exposure and the cost.
4. **See.** The stand advances quickly; the harvest approaches in midsummer; the lot shows a 32 lb/bu test weight and a grade.
5. **Do next.** The player harvests before a wet spell, stores with airflow, and sells feed or food grade.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the oats guide | Records → Crops → Oats | none | Window, seed-rate note, feed/food channels, mould warning |
| Calculate seed | Planting dialog → Seed | Acres, bu/ac rate | Seeds and bags needed at 32 lb/bu |
| Plant | Field card → Plant | Field, rate, depth | Work order queued with frost exposure |
| Choose nurse crop | Planting dialog → Companion | Companion crop, rate | Companion plan with a competition trade-off note |
| Scout | Field card → Scout | Field | Stand, disease, mould risk |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Moisture and drydown preview at 32 lb/bu |
| Store | Storage tab → Bin | Bin, airflow setting | Mould risk and aeration advice |
| Sell | Market desk → Oats | Channel, lot | Feed vs food grade and net check |
| Enter acres and rate | Seed calculator → Acres / bu-ac | Acres (whole or decimal, bounded), bu/ac rate with the oat default preset and a step | Pounds, seeds and bags update live, each with its unit |
| Choose a bin and airflow | Storage tab → Bin / Airflow | Bin picker by name, airflow on/off or fan hours | Mould-risk estimate and the aeration sentence update before saving |

## Screens and panels

- **Oats crop guide.** An early-spring ribbon, a "Why bushels?" card that explains the seed-rate unit, a mould-risk note and the feed/food grade explainer.
- **Seed calculator.** The player enters acres and sees bu/ac → pounds → seeds → bags, with the 32 lb/bu seed weight always named.
- **Nurse-crop card.** A companion picker with a short "what this does" note, a competition warning and the effect on both crops.
- **Field card.** Stage timeline, frost chip in early spring, water/nitrogen stress, disease pressure and a harvest countdown.
- **Harvest panel.** Moisture, test weight, a 16% severe gate, shatter/lodging warnings and a drydown forecast.
- **Bin card.** Moisture, temperature, airflow status, days held and a mould-risk meter with a plain recommendation.
- **Market desk.** Feed-grade and food-grade cards with grade requirements and net settlement.
- **Empty state.** "No oats yet" offers a short "first crop in the ground" lesson.

## Feedback and consequences

- The seed-rate unit is never silently converted: the dialog shows both bu/ac and seeds/ac.
- A frost event shows the stage, the loss and the replant option.
- Low test weight is explained once, then referenced wherever it affects shrink or grade.
- A damp bin shows a rising mould risk with an airflow recommendation and a "sell now" alternative.
- Feed vs food grade is compared on the same lot card with the reason for each grade.
- The planting dialog ends in a receipt: acres, bu/ac entered, bags bought, cost, frost exposure and the round spent, with "Plant another field" beside "Done".
- The calculator shows the whole 32 lb/bu chain - acres, bu/ac, pounds, seeds, bags - before the purchase button, and the deal line shows cost and cash after beside it, so no conversion is hidden behind a single total.

## Progression and unlocks

- Oats unlock as the early-spring crop after the first year.
- The nurse-crop option unlocks after a cover-crop or companion lesson.
- Food-grade buyers unlock after a storage-quality lesson or a food-hub delivery.
- Airflow controls unlock with the first grain-storage lesson.

## Failure and recovery

- **Frozen or crusted stand:** the field card explains the loss, offers replant and shows the adjusted window.
- **Wet harvest:** the panel shows mould risk, drying cost and the food-grade risk.
- **Mouldy bin:** the bin card recommends airflow, drying or immediate sale with the discounts shown.
- **Food-grade rejection:** the reason (test weight, moisture, dockage) and the feed fallback are shown together.
- **Untrafficable field or broken machine:** rollback with no charge and a next valid action.

## Workers and automation

- An aeration automation rule can be set to "run fan when bin moisture rises"; the rule preview explains when it will fire.
- The harvest crew preset works for small grains and shares the calendar with wheat and barley.
- The AI cockpit can run a "feed or food grade" job that compares the two channels for a lot.

## Accessibility and comfort

- The seed calculator labels every unit and supports keyboard entry with inline validation.
- Mould risk uses text, icon and color; the airflow recommendation is a sentence, not just a gauge.
- Charts have table alternatives and respect reduced motion.
- The nurse-crop comparison reads as a list in screen readers.
- The seed calculator is fully keyboard operable: the acres and rate fields accept typed values, the converted chain updates as a single live-region sentence, and errors appear inline at the field with `role="alert"`.
- The bu/ac → bags chain stacks vertically at 360 px with no horizontal overflow, every value carries its unit, and steppers meet the 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student can plant a crop, knows what a test weight is from corn or wheat, and has opened a bin card.
- **Likely misconception:** a bushel is a bushel. The seed calculator must show the 32 lb/bu chain - acres → bu/ac → pounds → seeds → bags - with every unit named.
- **First success:** plant early, watch the bu/ac rate convert to bags, and harvest a lot whose 32 lb/bu test weight carries into grade and price.
- **Teaching order:** the early window and frost risk, the seed-rate unit, test weight, nurse cropping, harvest moisture, bin airflow, feed versus food grade.
- **Safe practice:** the seed calculator previews the conversion before purchase, and the nurse-crop card states its competition trade-off before the player commits.

## Usability risks

- **Entering a seed rate in the wrong unit** - prevention: the calculator labels bu/ac and seeds/ac side by side with inline validation; recovery: the field keeps the entered acres and asks for a corrected rate.
- **Ignoring a damp bin** - prevention: the mould-risk meter pairs a sentence with the airflow recommendation; recovery: the bin card offers airflow, drying or immediate sale with discounts shown.
- **Expecting food grade without the grades** - prevention: the food-grade card lists test-weight, moisture and dockage requirements; recovery: a rejection names the reason and the feed fallback.
- **Planting into frost** - prevention: the frost chip and exposure line appear in the planting dialog; recovery: a frost event shows stage, loss and the replant option.
- **A damp-lot reading disappearing because the meter has no number** - prevention: the mould meter always shows moisture %, temperature and days held as text; recovery: if a sensor value is missing the bin card says "not published" and asks the player to check, never shows a comfortable zero.
- **An out-of-band seed rate silently clamped** - prevention: the rate field validates with the allowed band and a reason at the field; recovery: the entered acres are kept and the player is asked for a corrected rate.

## Emotional experience and pacing

- **Before:** the eager start-of-spring feeling - first crop in the ground.
- **During:** quick, low-friction work, with one eye on the bin moisture.
- **After:** either a clean sale, or a salvaged feed lot that still taught something.
- **Peak and ending:** the first test-weight reading on the lot card is the peak; the feed-versus-food split at the market desk is the ending. Remove the sense that oats are a throwaway crop.

## Juice and feedback moments

- **Seed calculator converts** (level 1): bu/ac rolls into pounds, seeds and bags with each unit labeled; reduced motion: all values appear at once; sound: none.
- **Bin mould risk rises** (level 2): the meter warms from green to amber and the airflow sentence appears; reduced motion: static meter with the sentence; sound: none.
- **Food-grade lot accepted** (level 3): the grade stamp lands on the lot card and the premium line fills; reduced motion: the stamp and premium appear highlighted; sound: opt-in stamp thunk.

## Open questions

- Does the 32 lb/bu story land in one season, or does it need a side-by-side with wheat's test weight?
- Is the nurse-crop trade-off visible enough to be a real choice rather than a tutorial nudge?
- At what moisture does a student actually react to the bin warning instead of selling later anyway?

## Acceptance criteria

- [ ] A student can explain why oats are seeded in bushels and how the 32 lb/bu weight affects the lot.
- [ ] The planting dialog shows bu/ac, seeds/ac, frost exposure and cost before commitment.
- [ ] A damp bin shows mould risk and a concrete airflow or sale recommendation.
- [ ] Feed and food grade are clearly distinguished with the reason for the grade.
- [ ] The nurse-crop option changes something visible in the field plan.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or bin id appears on a player surface; bins are chosen by name and the seed chain reads in words.
- [ ] Acres and the bu/ac rate are bounded, unit-labelled and defaulted, and an invalid entry is explained at the field instead of clamped.
- [ ] The calculator shows the full 32 lb/bu chain with cost and cash after before commitment, and the planting ends in a receipt.
- [ ] The bin card's mould risk is text plus number, is announced, and a missing sensor value reads "not published", not zero.
- [ ] The calculator is axe-clean, keyboard complete and overflow-free at 360 px.
- [ ] A test names the behaviour: entering acres and a bu/ac rate renders pounds, seeds and bags with the 32 lb/bu weight named.

## Core dependencies (out of scope)

- The actual seed-rate conversion, test-weight profile and mould/spoilage model.
- The nurse-crop interaction model.
- The small-grain disease and frost model.
- Feed and food market pricing.
