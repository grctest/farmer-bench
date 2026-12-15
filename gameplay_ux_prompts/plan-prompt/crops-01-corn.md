# Corn (field) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-01-corn.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a first-year row-crop farmer who can read a cornfield: pick the right ground, time the planting, feed the crop, survive tasselling weather, bring the combine in at the right moisture and turn a graded lot into a fair check.

## Goals

- Make corn the approachable "learn the season" crop: a full plant → tend → harvest → store → sell loop with no hidden steps.
- Teach the four big corn levers in plain language: planting timing, nitrogen, water at flowering, and harvest moisture.
- Make the continuous-corn penalty and the soybean/alfalfa rotation credit visible before the player commits a field.
- Turn every yield loss into a named, explainable cause (crusting, heat at tassel, frost, disease, header mismatch, wet grain).
- Show storage as a real decision: dry it, aerate it, sell it now, or gamble on the price and risk spoilage.
- Reward stewardship: no sprays beside foraging hives, safe bin entry, and no over-application of nitrogen on wet ground.

## Where it appears

- **Guided Farm:** the spring plan board ("Corn fits River Bottom"), the Field card, the Today checklist, the Harvest banner, the Market desk and the Storage tab.
- **Manual:** the Field drawer, the Crop guide (Records → Crops → Corn), the action palette entries for plant, fertilize, irrigate, scout, spray, harvest, dry, store and sell, plus schema-driven forms for each.
- **AI cockpit:** a Corn job card showing the stand stage, stress chips, predicted harvest window and the plain-language trace of every tool call the model makes on this crop.

## Core loop

1. **Notice.** A field is idle in spring, or the Field card shows a corn stand with a stress chip ("Water short at flowering", "Heat spike at tassel", "Frost risk before maturity").
2. **Choose.** The player opens the Crop guide, compares corn against the hybrids and rotation options, picks a field, a variety and a nitrogen plan.
3. **Confirm.** The planting dialog previews seed, fertilizer, lime, machine and crew cost, the planting-window position, the soil-temperature gate and the projected insurance deadline.
4. **See.** The field advances through stages on the map and in the Field card; each stress event appears as a journal line with a cause and a suggested response.
5. **Do next.** The player scouting, sprays, irrigates, splits nitrogen, books the combine at the right moisture, routes the grain to a bin or dryer, then sells the graded lot.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the corn guide | Records → Crops → Corn | none | Window, stages, soil hints, rotation notes and market channels |
| Choose a field for corn | Spring plan board or Field drawer | Field, crop, variety | Field plan staged with a rotation-fit hint |
| Plant | Field card → Plant, or action palette | Variety, population, depth, seedbed check | Work order queued; soil-temperature and trafficability gates shown |
| Apply nitrogen | Field card → Fertilize | Product, rate, timing | Timing advice against the uptake curve; cost preview |
| Scout | Field card → Scout | Field | Pest/disease/stand report with a recommended window |
| Spray | Field card → Spray | Product, rate, machinery | Label window, bee-hazard adjacency and PHI/REI shown |
| Irrigate | Field card → Irrigate | Field, amount | Water-use hint and water cost |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Drydown forecast, expected loss and dockage preview |
| Dry or store | Storage tab → Bin / Dryer | Bin, batch, target moisture | Cost, safe-storage band and spoilage risk |
| Sell | Market desk → Sell corn | Channel, lot, timing | Settlement ticket with grade, shrink and net check |

- **Planting form controls:** variety is a select of the available hybrids with maturity and trait notes; population is a bounded integer (seeds/ac, min/max from the hybrid) defaulted to the recommended rate; depth is a bounded number in cm with a step; the seedbed check is a read-only gate, not an input.
- **Pickers over ids:** field, bin, buyer and lot are pickers labelled with crop, acres, fill level or channel; a lot id appears only beside the product in a hover title.
- **Units:** every number carries its unit (bu/ac, lb/ac, °C, mm, %, $/bu, acres) and the settings toggle changes the display unit without changing the value.

## Screens and panels

- **Corn crop guide.** A hero card with a season ribbon (planting window, optimum band, final planting day, harvest window), "This crop likes / struggles with" soil and weather chips, a rotation-memory explainer, and a "What can go wrong" checklist linking to scouting.
- **Field card.** A stage timeline (planted → emergence → vegetative → flowering → grain fill → mature), a stand count, a water/nitrogen/heat/disease chip row, a pollination note at flowering, and the next best action button.
- **Planting dialog.** Soil-temperature gauge against the 10 °C gate, trafficability badge, seed-variety comparison table with maturity and trait trade-offs, population estimate, cost breakdown and the insurance final-planting marker on the window ribbon.
- **Nitrogen planner.** A simple split-application timeline with a "how much is left in the soil" bar, a leaching/denitrification warning on wet ground, and the cost per pound.
- **Harvest readiness panel.** Moisture gauge against the 15–20% market band and the 13–15% safe-storage band, a severe-moisture warning near 22%, a drydown forecast, the matched-header check and expected shrink and drying cost before the player books the combine.
- **Grain ticket and lot card.** Grade, test weight, moisture, dockage and a "how this price was built" expander.
- **Bin and dryer workspace.** Each bin is a card with moisture, temperature, days held, prepped/bated state, spoilage risk and aeration status; the dryer shows batches, fuel and cost.
- **Market desk.** Channel comparison (spot elevator, co-op contract, direct CSA, food hub, identity-preserved), standing and reputation notes, and a settlement preview that always matches what the player will actually receive.
- **Empty states.** "No corn on the farm yet" offers a short guided plant-a-field walkthrough; "No lots in storage" explains that harvest fills a bin or the grain goes to a buyer.

## Feedback and consequences

- Before commitment: full cost, yield estimate band with the reasons behind it, planting-window loss slope, moisture discount and the insurance deadline.
- After commitment: a journal entry per material event with a cause, a magnitude and a suggested next step ("Crusted stand after 24 mm rain; replant would cost $X and recover Y bu").
- Every stress chip expands into a short "why" card with the stage, the weather or soil cause and the mitigation.
- Spoilage, shrink and grade loss must always show as bushels and dollars, not an unexplained lower sale price.
- Pollinator adjacency is a visible warning before a flowering spray, not a post-hoc fine.
- **Planting receipt:** a planting ends in an in-dialog receipt - seed, fertilizer and lime cost, the machine and crew used, the date planted against the window, and the projected insurance deadline - with "View field" and "Done".
- **Deal before commitment:** the planting dialog lays out seed, fertilizer, lime, machine and crew cost, cash after, the window position and the soil-temperature gate before the Confirm button is enabled.

## Progression and unlocks

- Corn is available in the opening spring as a starter crop, with the hybrid and the 95/105/115-day varieties revealed as the player finishes the first planting tutorial.
- Nitrogen splitting, irrigation scheduling and grain drying unlock as guided lessons after the first harvest.
- Identity-preserved corn appears after the player has met a specialty buyer or completed a food-hub delivery.
- Continuous-corn pressure is taught the second time corn follows corn: the Field card shows the 5/10/15% penalty and offers a rotation comparison.

## Failure and recovery

- **Too early or too late planting:** the dialog states the expected loss in bushels, offers the next field or a replant, and never blocks the player without an explanation.
- **Untrafficable field:** the work order is refused with "The field is too wet to carry a machine", the next dry-window estimate, and no charge.
- **Broken or mismatched machine:** the work order rolls back, the player keeps the seed, and the card offers "Book the right header" or "Hire a custom combine".
- **Wet grain or hot bin:** a red bin card shows the spoilage clock, the dryer option and the "sell now at a discount" option side by side.
- **Rejected or unsellable lot:** the lot card explains the reason (severe moisture, sample grade, mycotoxin suspicion, lost IP contract), offers drying, a grade-haircut spot sale, feed diversion or a hard stop, and never silently creates cash.
- **Duplicate or impossible request:** a plain toast ("This order is already booked for today") with no charge.

## Workers and automation

- Corn work orders show the machine, the crew and the hours they consume; a queued order explains what it is waiting for (machine busy, crew unavailable, phase locked).
- The Crew panel supports a "corn harvest crew" preset: combine, grain cart or truck, operator and truck driver.
- Automation rules can be set for aeration, dryer start/stop and nitrogen reminders; each rule shows what it will do and requires a one-time confirmation.
- Hired custom work is offered as a price and lead-time card when the player's own combine is unavailable.

## Accessibility and comfort

- Full keyboard path for plant → tend → harvest → store → sell, with focus visible on every card and dialog.
- Units are always labeled (bu/ac, lb/ac, °C, mm, $/bu) and a settings toggle switches bushels and hectares without changing the underlying numbers.
- Stress chips pair color with an icon and text; grade and moisture never rely on color alone.
- The stage timeline and weather ribbon honor reduced-motion settings; no essential information is carried only by an animation.
- Numbers use grouped thousands and a consistent cents format; every price shows the unit.
- Plain-language mode replaces agronomic jargon with a short definition on first use.
- The plant → tend → harvest → store → sell path is fully keyboard operable: each dialog opens focused on its first field, traps focus, closes on Escape with a discard guard and returns focus to the field card.
- At 360 px the field card, planting dialog and bin workspace stack in one column with no horizontal overflow; stepper and +/- controls meet the 44 px target and the stage timeline scrolls as a labelled region.
- Axe reports no serious or critical violations with the planting dialog and the grain ticket open; "Plant", "Harvest" and "Sell" match their visible labels.

## Player mental model and learnability

- **Prerequisites:** the student can read a field tile (crop, stage, acres) and knows a crop season has planting, growing and harvest windows.
- **Likely misconception:** rain equals enough water. The model tracks soil moisture, so a wet week can still leave the profile short at flowering; the field card must show rainfall and moisture separately.
- **First success:** plant one field with the window ribbon and the 10 °C soil-temperature gate visible, then watch the stage advance after a phase.
- **Teaching order:** field selection, planting window and soil temperature, nitrogen basics, harvest moisture, storage and sale.
- **Safe practice:** a starter field or practice mode makes the first planting low-stakes, and the corn guide stays one click from the field card.

## Usability risks

- **Reading the moisture band as a target** - prevention: label it as a range with text ("13-15% safe storage, 15-20% market"); recovery: the harvest panel explains the trade-off before the combine is booked.
- **Committing a field without seeing the rotation penalty** - prevention: the rotation-fit hint sits beside the picker; recovery: the preview shows the penalty in bushels and dollars and can be cancelled.
- **Losing the planting form after a rejection** - prevention: validate inline; recovery: keep every value and link the error to the field.
- **Trusting a yield band as settled** - prevention: every projection is marked "estimate" and the graded ticket is visually separate; recovery: the journal places estimate beside actual.
- **A moisture or price with no unit** - prevention: every gauge and ticket value carries its unit and the band it sits in; recovery: the "how this price was built" expander shows each term with its unit.
- **A planting form trapped after a rejection:** prevention: the dialog keeps every value and validates inline; recovery: the error links back to the field and the player can fix or cancel without losing the draft.

## Emotional experience and pacing

- **Before:** curiosity and ownership ("which field fits corn?").
- **During:** focus, with a little tension at the planting window and at tassel weather.
- **After:** relief and pride at harvest; honesty, not shame, when the yield falls short.
- **Peak and ending:** the combine bringing in a graded lot is the peak; the market ticket is the ending. Both should feel earned and legible.

## Juice and feedback moments

- **Planting confirm** (level 2): the seed glyph travels to the field, the stage chip crossfades, cash rolls; reduced motion: instant tile flash with the result strip; sound: dry papery click, opt-in.
- **Stress chip expands** (level 1): a short "why" card with stage, cause and mitigation; reduced motion: same; sound: none.
- **Harvest** (level 3): the yield counts to the exact value, the bin fills and the moisture gauge settles; reduced motion: final values with a highlight; sound: rustle, opt-in.
- **Badly stored lot** (level 2): the spoilage clock advances in warm amber, not alarm red; reduced motion: static clock; sound: none.

## Open questions

- What is the smallest starter field that makes the first planting meaningful without overwhelming a new student?
- Should the corn guide open automatically on first visit, or wait until the player asks?
- Which yield-loss cause is most common in a student's first season, and is it the one the UI explains best?

## Acceptance criteria

- [ ] A student can go from empty field to sold corn without reading JSON or a tool name.
- [ ] The planting dialog shows the window position, soil-temperature gate and insurance deadline before the player commits.
- [ ] Every yield-loss event has a named cause, a magnitude and a suggested response in the journal.
- [ ] The harvest panel previews moisture, shrink, drying cost and storage risk before the combine is booked.
- [ ] A badly stored lot visibly loses value, and the bin card explains why.
- [ ] Every sale channel shows the same graded settlement the player actually receives, and no caller-supplied price path exists in the UI.
- [ ] A rejected or unsellable lot has a defined next action and never turns into unexplained cash.
- [ ] A flowering spray beside hives shows the hazard before the player confirms.
- [ ] Replaying the same season reproduces the same rotation penalty and the same storage outcome for the same choices.
- [ ] No raw tool name, lot id or JSON appears on the field card or the grain ticket; ids live only in hover titles.
- [ ] The planting dialog's inputs are bounded, unit-labelled and defaulted, and the soil-temperature gate is shown before Confirm.
- [ ] Every number on the harvest panel and market desk is unit-labelled, and every projection is marked as an estimate.
- [ ] Planting and selling each end in an in-dialog receipt, not a toast.
- [ ] A 360 px render of the planting dialog has no horizontal overflow, and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The physiological yield model, weather generation, disease pressure and nutrient uptake curves that decide the actual bushels.
- The market price simulation and the scoring formula that converts a season into a FarmBench score.
- Catalog data for varieties, machine capacities and grain-handling profiles.
- Cross-year save semantics needed by any crop whose harvest crosses the season boundary.
