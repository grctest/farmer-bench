# Sorghum (millet) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-06-sorghum.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like the farmer who bets on the hot, dry field everyone else writes off, plants sorghum, and watches it keep growing while the corn beside it curls up.

## Goals

- Teach sorghum as a drought hedge: a higher heat ceiling and a flatter stress response, honestly presented.
- Make the comparison with corn a first-class decision on a hot, dry field, not a catalog paragraph.
- Be honest about confidence: if the drought response comes from a generic fallback rather than a sorghum-specific curve, the UI must say "estimated" rather than promise a precise advantage.
- Cover the full crop loop: warm planting, N at 100 lb/ac, harvest at 56 lb/bu, storage and 450¢/bu sale.
- Confirm the corn header really works on sorghum without a mismatch penalty.

## Where it appears

- **Guided Farm:** the plan board on a hot, dry field ("Sorghum tolerates this ground better than corn"), the Field card heat/drought chips, the Harvest banner and the Market desk.
- **Manual:** the Crop guide's corn comparison table, the Field drawer, the header picker and the action palette entries for the full crop loop.
- **AI cockpit:** a Sorghum job card showing the heat ceiling, the drought-response estimate and the model's crop-choice reasoning.

## Core loop

1. **Notice.** The field summary shows a hot, dry site or a low water-holding soil, and the plan board suggests sorghum.
2. **Choose.** The player compares sorghum against corn on this field: heat tolerance, water response, expected yield, cost and price.
3. **Confirm.** The planting dialog shows the May 15 – Jul 5 window, the 38 °C heat ceiling and the cost.
4. **See.** During a heat wave the field stays green while the stress chip reads "Heat: within sorghum's tolerance"; during a drought the stress chip shows the estimated response.
5. **Do next.** The player fertilizes, scouts, harvests with a compatible header, stores at 13–13.5% and sells at the sorghum reference price.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare sorghum vs corn | Records → Crops → Sorghum | Field | Side-by-side heat, water, yield, cost and price |
| Plant | Field card → Plant | Field, population, depth | Work order queued with the warm-soil window |
| Fertilize | Field card → Fertilize | Product, rate, timing | Uptake timing hint and cost |
| Scout | Field card → Scout | Field | Heat, drought, pest and disease report |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Header-compatibility check and loss preview |
| Store | Storage tab → Bin | Bin, target moisture | Safe-storage band and spoilage clock |
| Sell | Market desk → Sorghum | Channel, lot | Grade, shrink and net check |
| Pick the field | Comparison → Field | Field picker with acreage, soil and this season's water history | The comparison re-reads for that field; no comparison ever runs on a generic default |
| Set population and depth | Planting dialog → Population / Depth | Bounded seeds/ac with the sorghum default, depth in inches with a soil-moisture hint | Review lists the exact values before the work order is queued |

## Screens and panels

- **Sorghum crop guide.** A "Drought hedge" hero card with a heat-ceiling dial and a water-response chart that plots sorghum beside corn, annotated "estimated" where the response is not crop-specific.
- **Field-fit comparison.** On a selected field: soil, expected water stress, corn vs sorghum projected yield bands, input cost and net comparison.
- **Field card.** Stage timeline (planted → emergence → vegetative → boot → flowering → grain fill → mature), heat chip, drought chip with a confidence note, N/water stress, disease pressure.
- **Harvest panel.** Moisture against the 13–14% market band, 13–13.5% storage band, an 18% severe gate, and the header check ("Corn header covers sorghum: OK").
- **Lot card and Market desk.** 56 lb/bu test weight, grade, dockage, the 450¢/bu reference and channel comparison.
- **Empty state.** "No sorghum yet" offers a "try the drought hedge" lesson.

## Feedback and consequences

- Heat events say whether they are inside or above the 38 °C ceiling, and show the yield effect.
- Drought events show the stress response and mark it "estimated" when it comes from a generic curve.
- The corn comparison is repeated after harvest in the season review: which crop actually won on this field and why.
- Header compatibility is confirmed before booking, and a mismatch never charges the player twice.
- Price settlement always shows the sorghum reference, never corn's.
- The planting dialog ends in a receipt: field, acres, population, cost, the warm-soil window and the round spent, with "Plant another field" beside "Done".
- The comparison card shows current state beside each choice (this field's soil, water stress so far, corn and sorghum projected yield bands), and an estimated band is drawn as a range labelled "estimated", never as a single settled number.

## Progression and unlocks

- Sorghum unlocks after the first corn season, as a "hot, dry ground" alternative.
- The heat-ceiling comparison and the drought-response chart unlock with the weather lesson.
- Advanced players can run a split-field trial: corn on one half, sorghum on the other, with a season summary.

## Failure and recovery

- **Cold snap after planting:** the field card shows stand loss and the replant decision.
- **Late planting:** the card shows the compressed season and the frost risk in the harvest tail.
- **Header mismatch:** the work order is refused with the correct header named and no charge.
- **Wet or hot bin:** the bin card shows the spoilage clock and the dryer or sale options.
- **Uncertain drought response:** the UI states the uncertainty and does not claim a guaranteed advantage.
- **Unsellable lot:** grade-haircut sale, feed diversion or hard stop with an explanation.

## Workers and automation

- Sorghum shares the corn header and harvest crew; the scheduler shows the conflict and suggests an order.
- Automation reminders can watch the heat and frost windows.
- The AI cockpit can run a "corn or sorghum on this field" job and report both projected outcomes.

## Accessibility and comfort

- The comparison chart has a table alternative and a text summary.
- "Estimated" and confidence labels are plain words, not just faded styling.
- Heat and drought chips use icon + text + color.
- Numbers always carry their unit (bu/ac, lb/ac, °C, $/bu).
- The comparison chart's table alternative is reachable by keyboard, and each projected band announces "estimated" as a word, not just a faded style.
- The comparison and planting dialog stack to one column at 360 px with no horizontal overflow, and the header picker options are at least 44 px tall.

## Player mental model and learnability

- **Prerequisites:** the student has grown corn and can read a stress chip, a yield projection and a $/bu price.
- **Likely misconception:** sorghum is simply drought-proof. The heat-ceiling dial and the "estimated" labels must show a tolerance advantage, not immunity.
- **First success:** compare corn and sorghum on the same hot field, plant in the May 15 – Jul 5 window, and see the field stay green through a heat wave at 38 °C.
- **Teaching order:** what sorghum is, the heat ceiling, the drought hedge with its confidence note, header compatibility, 56 lb/bu storage, the 450¢/bu reference.
- **Safe practice:** the split-field trial lets the student plant both crops and compare at the season review, and the field-fit card previews the trade before any seed is bought.

## Usability risks

- **Trusting the drought chart as sorghum-specific** - prevention: the chart is annotated "estimated" wherever the curve is generic; recovery: the stress chip repeats the confidence note in plain words.
- **Ignoring the header scope** - prevention: the harvest panel confirms "Corn header covers sorghum: OK" before booking; recovery: a refused work order names the correct header and charges nothing.
- **Comparing on a generic field** - prevention: the comparison uses this field's soil and weather; recovery: the season review repeats the result with the actual yield.
- **An estimated drought response rendered as a settled curve** - prevention: the band is a range with "estimated" in words plus a confidence note; recovery: the season review replaces the estimate with the actual outcome and says which was right.
- **A header that looks compatible until the work order** - prevention: the harvest panel checks crop scope in the picker and disables incompatible headers with the reason visible; recovery: the refusal names the correct header and charges nothing.

## Emotional experience and pacing

- **Before:** a contrarian's interest - the field everyone else writes off.
- **During:** quiet vindication during heat, with an honest wobble during drought.
- **After:** a fair verdict, even when corn wins.
- **Peak and ending:** the green field in a heat wave is the peak; the post-harvest corn-versus-sorghum review is the ending. Remove any sense of a guaranteed win.

## Juice and feedback moments

- **Heat wave passes** (level 2): the heat chip holds green while the corn field beside it wilts; reduced motion: static chip text with the °C value; sound: none.
- **Header check passes** (level 1): the harvest panel ticks "Corn header covers sorghum: OK"; reduced motion: same; sound: none.
- **Season review compares crops** (level 2): the two yield bars settle and the reason line appears; reduced motion: numbers with the reason; sound: none.

## Open questions

- Is the "estimated" label enough for a student to distrust a precise-looking drought chart?
- How do we make a corn loss on the neighbouring half visible without shaming the choice?
- Does the 450¢/bu reference need a side-by-side with corn's price to make the lower price honest?

## Acceptance criteria

- [ ] A student can explain the sorghum drought hedge and when it should beat corn.
- [ ] The comparison screen uses this field's soil and weather, not a generic claim.
- [ ] Any non-crop-specific drought response is visibly labeled as an estimate.
- [ ] A heat event inside the ceiling is explained differently from one above it.
- [ ] The corn header is accepted for sorghum harvest without a mismatch penalty.
- [ ] Sorghum settles at its own reference price, not corn's.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or field/header id appears on a player surface; the header check reads in words ("Corn header covers sorghum").
- [ ] Population and depth are bounded, unit-labelled and defaulted, and an invalid value is explained at the field.
- [ ] Every projected yield band is a labelled range marked "estimated" in words, never a single settled number.
- [ ] The comparison is run against a chosen field, and the planting ends in a receipt with the window and round.
- [ ] The comparison chart is axe-clean, keyboard readable, and has a table alternative that fits 360 px without overflow.
- [ ] A test names the behaviour: a generic drought curve renders with an "estimated" label and a sorghum-specific one does not.

## Core dependencies (out of scope)

- The actual water-stress fallback curve and the heat-ceiling yield model.
- The 56 lb/bu grain-handling profile and the storage spoilage model.
- Market pricing for sorghum and the corn comparison.
- Header crop-scope data in the equipment catalog.
