# Dry beans - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-10-dry-bean.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the tension of a delicate harvest: beans that must come in wet but be dried gently, a shared disease history that punishes a lazy rotation, and a graded lot where splits and foreign matter cost real money.

## Goals

- Teach that dry beans are storage-sensitive: harvest at 16–22%, dry to 15% with air **below 35 °C**, and keep the bin cool.
- Make the three-year rotation and the shared Sclerotinia risk with sunflower visible before planting.
- Show the low 40 lb/ac nitrogen target as intentional, not as a missing input.
- Make split beans and foreign matter part of the grade story.
- Cover the contract fallback and the feed diversion path.

## Where it appears

- **Guided Farm:** the late-spring plan board with a rotation warning, the dryer control card, the Harvest banner and the Market desk.
- **Manual:** the Crop guide, the rotation-history panel, the dryer settings form, the Field drawer and the action palette for plant, scout, spray, harvest, dry and sell.
- **AI cockpit:** a Dry Bean job card with stand, Sclerotinia pressure, moisture and the model's drying decisions.

## Core loop

1. **Notice.** The plan board flags a field with sunflower history or a wet September forecast.
2. **Choose.** The player picks a field with a three-year break, plants, and plans a gentle drying batch.
3. **Confirm.** The planting dialog shows the 105,000 seeds/ac, the low N target and the harvest-moisture window.
4. **See.** Pod fill, disease pressure and a mature crop that may come in above 22%.
5. **Do next.** The player harvests, sets the dryer below 35 °C, stores cool and sells the graded lot.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the dry-bean guide | Records → Crops → Dry beans | none | Window, drying ceiling, rotation note, channels |
| Check rotation history | Spring plan board → Rotation view | Field | Sclerotinia pressure from sunflower and the break recommendation |
| Plant | Field card → Plant | Field, population, depth | Work order queued with the May 15 – Jun 20 window |
| Scout | Field card → Scout | Field | Stand, disease, pod fill and maturity report |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Expected moisture and loss preview |
| Dry | Storage tab → Dryer | Batch, target moisture, air temperature | Cost, time and a heat-damage warning above 35 °C |
| Store | Storage tab → Bin | Bin, airflow | Spoilage clock and aeration advice |
| Sell | Market desk → Dry beans | Channel, lot | Grade, splits, dockage and net check |

## Screens and panels

- **Dry-bean crop guide.** A storage-sensitive badge, a drying-ceiling card ("Air above 35 °C damages seed quality"), a rotation diagram naming sunflower as a shared host, and the 40 lb/ac N note.
- **Rotation-history panel.** Field-by-field history with a Sclerotinia pressure meter and a "why three years?" explainer.
- **Planting dialog.** Population, stand expectation, low N target with an explanation, cost and harvest-window estimate.
- **Field card.** Stage timeline, disease pressure, water/nitrogen stress and a maturity chip.
- **Harvest panel.** Moisture vs the 16–22% harvest band and 22% severe gate, a drydown forecast and shatter warnings.
- **Dryer card.** Air temperature dial with a hard 35 °C safety line, target moisture, expected time, fuel cost and a heat-damage warning.
- **Bin card.** Moisture, temperature, days held, spoilage risk and aeration.
- **Lot card and Market desk.** Grade, splits, foreign matter, moisture and net settlement; contract fallback shown.
- **Empty state.** "No dry beans yet" offers a "gentle harvest" lesson.

## Feedback and consequences

- The 35 °C ceiling is enforced with a clear explanation, not a silent cap.
- Sunflower history raises the disease pressure meter with a named cause and a suggested break.
- Low N is shown as a deliberate plan with the crop's nitrogen behavior explained.
- Splits and foreign matter appear on the grade ticket with their price effect.
- A wet lot shows drying cost versus feed diversion side by side.

## Progression and unlocks

- Dry beans unlock after the player has used a grain dryer and seen a rotation lesson.
- The dryer temperature control unlocks with the first dry-bean harvest.
- Contract buyers unlock after a food-hub delivery.
- Advanced players can compare drying temperature settings on quality.

## Failure and recovery

- **Wet harvest:** the dryer card is pushed to the front with cost and time.
- **Overheated dryer:** a warning before confirmation; after the fact, the quality loss is shown.
- **Sclerotinia outbreak:** the field card names the cause, the loss and the rotation lesson.
- **Sample grade or rejected lot:** the reason, the feed diversion and the contract fallback are shown together.
- **Untrafficable field or broken combine:** rollback with no charge and a next valid action.

## Workers and automation

- The dryer can be automated with a rule "hold air at or below 35 °C"; the rule preview explains exactly when it runs.
- Harvest shares the combine and header crew with other row crops.
- The AI cockpit can run a "dry or divert?" job that compares net return.

## Accessibility and comfort

- The temperature dial has a numeric input and keyboard control, with the 35 °C threshold announced.
- Warnings pair text, icon and color.
- Tables announce units and sort by net price.
- Reduced motion keeps the dryer progress as a static bar.

## Player mental model and learnability

- **Prerequisites:** the student has used a grain dryer and seen a rotation lesson, and can read a moisture band and a grade ticket.
- **Likely misconception:** dry beans can be dried like corn with hot air. The dryer card pins the 35 °C ceiling to visible heat damage, not just a cap.
- **First success:** harvest a lot at 16–22%, set dryer air below 35 °C, and watch moisture fall to 15% without a quality loss.
- **Teaching order:** the gentle harvest band, the 35 °C drying ceiling, low N as intentional, the three-year rotation and shared Sclerotinia host, splits and foreign matter, contract fallback.
- **Safe practice:** the dryer preview shows cost, time and heat damage before the batch runs, and a rejected lot can be compared with feed diversion before choosing.

## Usability risks

- **Cranking the dryer past 35 °C** - prevention: the dial has a hard safety line and a warning before confirmation; recovery: the quality loss is shown after, with the grade effect.
- **Planting after sunflower without noticing** - prevention: the rotation-history meter names sunflower as the shared host before planting; recovery: the field card explains any outbreak with the rotation lesson attached.
- **Treating the 40 lb/ac N target as a bug** - prevention: the planting dialog explains the crop's nitrogen behavior; recovery: the guide's N note is one click away.
- **Assuming a rejected lot still pays** - prevention: the grade ticket shows splits and dockage in dollars; recovery: feed diversion and contract fallback are shown together.

## Emotional experience and pacing

- **Before:** care and caution - a crop that asks for gentleness.
- **During:** attentive drying, with the 35 °C dial as a steady hand.
- **After:** relief when a fragile lot grades well, or an honest lesson when it does not.
- **Peak and ending:** the dryer card holding below the line is the peak; the graded lot ticket is the ending. Remove the feeling that drying is a set-and-forget chore.

## Juice and feedback moments

- **Dryer air set below 35 °C** (level 1): the dial settles under the safety line and the moisture estimate updates; reduced motion: the same values; sound: none.
- **Drying batch completes** (level 2): the moisture bar reaches 15% and the quality meter holds; reduced motion: final values highlighted; sound: opt-in fan wind-down.
- **Sunflower-history warning** (level 1): the Sclerotinia meter rises with a named cause; reduced motion: same; sound: none.

## Open questions

- Is a hard cap at 35 °C clearer than a free dial with damage feedback?
- How much split-bean detail does a student need before the grade ticket makes sense?
- Does the shared sunflower host actually change a rotation plan, or is it a footnote?

## Acceptance criteria

- [ ] A student understands the 35 °C drying ceiling and why it matters.
- [ ] Sunflower history visibly raises Sclerotinia pressure before planting.
- [ ] The low 40 lb/ac N target is explained rather than looking like a bug.
- [ ] Splits and foreign matter affect the grade ticket with dollars shown.
- [ ] A rejected lot offers feed diversion or contract fallback without minting money.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The drying, heat-damage and storage-rot models.
- The shared Sclerotinia pathogen model across sunflower and dry bean.
- The 60 lb/bu grain profile and grade rules.
- Market pricing for dry beans.
