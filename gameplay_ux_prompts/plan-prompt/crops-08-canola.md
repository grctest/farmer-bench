# Canola / rapeseed (spring) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-08-canola.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the precision of a small-seed crop: a handful of seed per acre, a fragile stand, a flowering field that needs pollinators, and a bin of tiny oily seed that must stay dry or it will heat.

## Goals

- Teach that tiny seed changes everything: calibration, crusting risk, low expected stand and careful harvest settings.
- Make the pollination dependence visible at flowering.
- Teach the negative rotation lesson clearly: canola is an oilseed, but it does **not** get the legume nitrogen credit or the legume rotation bonus.
- Show the small-seed self-heating risk in storage.
- Cover the specialty oil channel and its quality gates.

## Where it appears

- **Guided Farm:** the early-spring plan board, the planting calibration card, the flowering pollination card, the Harvest banner and the Market desk.
- **Manual:** the Crop guide, the seed calculator, the rotation-credit explainer, the Field drawer and the action palette for plant, arrange hive, scout, spray, harvest, store and sell.
- **AI cockpit:** a Canola job card with the stand fraction, pollination status and the model's rotation reasoning.

## Core loop

1. **Notice.** The plan board offers canola as an early-spring option and the rotation panel warns if the previous crop was a legume.
2. **Choose.** The player picks a field, a fine seedbed and whether to rent hives.
3. **Confirm.** The planting dialog shows 5.5 lb/ac, the expected 0.65 stand, the crusting risk and the cost.
4. **See.** Emergence is thin but normal; flowering shows pollination; harvest is early-summer with a small-seed lot.
5. **Do next.** The player harvests carefully, dries and stores dry, and sells commodity or specialty oil.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the canola guide | Records → Crops → Canola | none | Window, small-seed notes, rotation-credit exclusion |
| Plan rotation | Spring plan board → Rotation view | Field, previous crop | "No legume credit for canola" explanation |
| Plant | Field card → Plant | Field, rate, depth | Work order queued with the 0.65 stand expectation |
| Arrange hive | Field card → Pollination | Provider, hive count | Cost and pollination boost preview |
| Scout | Field card → Scout | Field | Stand, crusting, disease and pollination report |
| Harvest | Field card → Harvest | Header, combine, settings | Small-seed loss warning and drydown preview |
| Store | Storage tab → Bin | Bin, target moisture | Self-heating risk and aeration advice |
| Sell | Market desk → Canola | Channel, lot | Grade, oil gates and net check |

## Screens and panels

- **Canola crop guide.** A "tiny seed" card (5.5 lb/ac, 0.65 stand), a pollination note and a prominent "Oilseed is not a legume" explainer with a before/after rotation diagram.
- **Rotation-credit panel.** If the previous crop was soybean, alfalfa or a cover mix, the panel explicitly says "No legume N credit and no legume rotation bonus for canola" and shows what the next crop would get instead.
- **Planting dialog.** A fine-seedbed check, crusting risk, seed-rate conversion to pounds and bags, expected stand and cost.
- **Field card.** Stage timeline, stand count with a "low stand is normal for canola" note, pollination status, water/nitrogen stress and disease pressure.
- **Harvest panel.** Moisture against the 8–9% ideal and 8–10% safe band, a 13% severe gate, shatter and small-seed loss warnings, and settings guidance.
- **Bin card.** Small-seed self-heating warning, moisture, temperature, days held and aeration.
- **Market desk.** Commodity channels and a specialty oil contract with quality gates.
- **Empty state.** "No canola yet" offers a "small seed, big care" lesson.

## Feedback and consequences

- The planting dialog never shows a phantom legume credit; the rotation ledger line is absent with an explanation, not a silent zero.
- Crusting after planting shows the loss and the replant option, with the small seed named as the reason.
- Hive cost and pollination boost appear together and in the season review.
- Damp storage shows a rapid self-heating meter and a concrete recommendation.
- Specialty oil settlement shows why a lot did or did not earn the premium.

## Progression and unlocks

- Canola unlocks after the player has managed one pollinated crop or one oilseed.
- The hives action unlocks with the pollination tutorial.
- The legume-credit lesson unlocks the first time canola follows a legume.
- Specialty oil buyers unlock after a buyer relationship.

## Failure and recovery

- **Crusted or failed stand:** the field card explains the small-seed cause and offers replant with the adjusted window.
- **Frost after early planting:** stand loss and replant decision are shown.
- **No hives at flowering:** the missed boost and a late-hive option are shown.
- **Wet or heating bin:** the bin card offers drying, aeration or immediate sale with discounts.
- **Specialty oil rejection:** the reason and the commodity fallback are shown together.
- **Untrafficable field or header mismatch:** rollback with no charge and a next valid action.

## Workers and automation

- Hives are a contractor input with cost and lead time.
- The harvest crew is shared with other summer crops; conflicts are shown.
- Automation alerts can fire at flowering and at a bin temperature threshold.
- The AI cockpit can run a "does canola fit this rotation?" job with the legume-credit exclusion explained.

## Accessibility and comfort

- The rotation diagram has a text equivalent.
- Tiny-seed numbers use clear decimals and units (lb/ac, seeds/ac, bags).
- Pollination and self-heating warnings use icon + text + color.
- Charts have table alternatives and honor reduced motion.

## Acceptance criteria

- [ ] A student can explain why canola gets no legume credit.
- [ ] The planting dialog shows the low expected stand as normal, not as a failure.
- [ ] The hive decision shows cost and benefit before commitment.
- [ ] A damp canola bin visibly self-heats and loses value.
- [ ] Specialty oil premium is only paid when its gates are met.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The actual legume-credit predicate in the rotation logic.
- The tiny-seed stand, crusting and shatter models.
- The small-seed storage self-heating model.
- Pollination and specialty oil terms.
