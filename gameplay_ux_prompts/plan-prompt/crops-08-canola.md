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
| Set seed rate and depth | Planting dialog → Rate / Depth | Rate in lb/ac bounded around 5.5 with a step, depth shallow with a fine-seedbed hint | Bags needed, expected stand and cost update live |
| Set harvest combine settings | Harvest panel → Settings | Drum speed, concave and fan presets for small seed, defaulted | Small-seed loss estimate changes beside each setting |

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
- The planting dialog ends in a receipt: rate entered, bags bought, expected stand, cost and the round spent, with "Plant another field" beside "Done".
- The deal block shows current state beside the choice - seed on hand, cash before and after, expected stand versus canola's normal fraction - and the absent legume credit is drawn as an explained gap ("no legume credit here"), never as a zero line that looks like a lost bonus.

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
- The rotation-credit panel is keyboard reachable and announces the exclusion as a sentence ("Canola earns no legume nitrogen credit"), so the message never depends on the diagram's strikethrough or colour.
- The planting dialog's decimals (lb/ac, seeds/ac, bags) stay aligned and unit-labelled at 360 px with no horizontal overflow, and the hive stepper meets 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has managed one pollinated crop or oilseed and can read a stand count and a seed-rate conversion.
- **Likely misconception:** any crop in a legume rotation earns the legume credit. The rotation-credit panel must say "No legume N credit and no legume rotation bonus for canola" with a before/after diagram.
- **First success:** plant at 5.5 lb/ac, see a thin 0.65 stand marked normal, and harvest a small-seed lot that dries down cleanly.
- **Teaching order:** tiny seed and calibration, expected stand and crusting, pollination at flowering, no legume credit, harvest settings, storage self-heating, the oil contract.
- **Safe practice:** the seed calculator and rotation explainer rehearse the numbers before planting, and the hives preview shows cost and boost together.

## Usability risks

- **Reading a normal thin stand as a failure** - prevention: the Field card says "low stand is normal for canola" with the expected fraction; recovery: the scout report separates crusting loss from normal emergence.
- **Expecting a legume credit after soybean or alfalfa** - prevention: the rotation panel shows the exclusion and what the next crop would get instead; recovery: the planting dialog never shows a phantom credit line.
- **Harvesting with grain settings** - prevention: the harvest panel names small-seed loss and shatter and gives settings guidance; recovery: the lot explains the loss in bushels and dollars.
- **Storing damp canola** - prevention: the bin card leads with the small-seed self-heating warning; recovery: it offers drying, aeration or immediate sale.
- **The no-credit message read as a bug or a lost bonus** - prevention: the panel states the exclusion with the reason (canola is an oilseed, not a legume) and shows what the next crop would earn instead; recovery: the guide's rotation explainer opens from the same line.
- **A thin stand dismissed as crusting, or a crusted stand dismissed as normal** - prevention: the scout report separates expected emergence from crusting loss with numbers; recovery: the replant offer appears with the adjusted window and cost.

## Emotional experience and pacing

- **Before:** careful, detail-oriented curiosity - a handful of seed per acre.
- **During:** watchful tension over emergence and bloom, then careful harvest.
- **After:** pride in a delicate crop brought in, or an honest lesson about crusting.
- **Peak and ending:** the flowering pollination card is the peak; the specialty-oil settlement is the ending. Remove the feeling that a thin stand means a mistake.

## Juice and feedback moments

- **Emergence** (level 2): a sparse row of seedlings appears with a "normal for canola" tag; reduced motion: the tag and stand count only; sound: none.
- **Hives pollinate** (level 2): bee glyphs move across the bloom and the fruit-set estimate rises; reduced motion: a static hive icon with the estimate; sound: opt-in buzz.
- **Oil contract settles** (level 3): the premium line fills and the grade stamp lands; reduced motion: the stamp and premium highlighted; sound: opt-in stamp thunk.

## Open questions

- Will a student who has only grown grains be alarmed by a 0.65 stand no matter how it is labeled?
- Is "no legume credit" best taught by contrast with soybean in the same rotation view?
- Does canola's tiny-seed story need a calibration mini-step, or is the calculator enough?

## Acceptance criteria

- [ ] A student can explain why canola gets no legume credit.
- [ ] The planting dialog shows the low expected stand as normal, not as a failure.
- [ ] The hive decision shows cost and benefit before commitment.
- [ ] A damp canola bin visibly self-heats and loses value.
- [ ] Specialty oil premium is only paid when its gates are met.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or field/lot id appears on a player surface, and the stand reads as a fraction with a plain-words explanation.
- [ ] The seed rate is bounded with a step, and every small-seed number carries its unit (lb/ac, seeds/ac, bags) from preview to settlement.
- [ ] The absent legume credit is shown as an explained gap with the reason, never as a silent zero, and the planting dialog has no phantom credit line.
- [ ] The hive decision and planting both end in receipts with cost and cash after.
- [ ] The rotation and bin cards are axe-clean, keyboard readable, and the planting dialog has no overflow at 360 px.
- [ ] A test names the behaviour: planting canola after a legume renders the exclusion sentence and no credit line.

## Core dependencies (out of scope)

- The actual legume-credit predicate in the rotation logic.
- The tiny-seed stand, crusting and shatter models.
- The small-seed storage self-heating model.
- Pollination and specialty oil terms.
