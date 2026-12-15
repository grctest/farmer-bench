# Corn (early hybrid) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-02-corn-early.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the real hybrid trade-off in their hands: paying a little more for seed that finishes eight days earlier, then watching a late-autumn frost decide whether that premium was genius or wasted.

## Goals

- Teach that "earlier" is not "better": the early hybrid escapes frost but gives up yield ceiling, disease tolerance and, in a non-RMA window, some insurance comfort.
- Make the frost-escape benefit visible as a date and a risk, not a flavor line on a seed bag.
- Show the seed premium in the ledger and the payoff only where frost risk is real.
- Keep the corn fundamentals (planting, nitrogen, water, harvest, storage, sale) consistent with field corn so the comparison is fair.
- Let the student compare two seed choices on the same field and see which one wins under this year's weather.

## Where it appears

- **Guided Farm:** the spring seed picker ("Early hybrid: finishes ~8 days sooner"), the Field card frost-risk chip, the Harvest banner and the season review comparing hybrids.
- **Manual:** the Crop guide entry, the variety comparison table, the Field drawer and the action palette forms for plant, spray, harvest, store and sell.
- **AI cockpit:** a Corn (early) job card with the hybrid's traits, the stand stage and the model's planting and harvest decisions in plain language.

## Core loop

1. **Notice.** The spring plan board flags a field with a short frost-free season or a frost pocket, or the player opens the corn guide and sees the early hybrid beside the full-season varieties.
2. **Choose.** The player compares maturity (−8 days), yield (96%), disease tolerance, seed premium and the planting window on a side-by-side card.
3. **Confirm.** The planting dialog shows the cost delta, the earlier harvest window and the non-RMA final-planting note before the player commits.
4. **See.** The stage timeline runs ahead of full-season corn; a frost-risk forecast appears near the harvest window; the lot carries the hybrid's disease and yield history.
5. **Do next.** The player harvests earlier, decides whether to store or sell into an early market, and reviews whether the frost escape actually mattered.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare hybrids | Records → Crops → Corn, or seed picker | Full-season vs early hybrid | Side-by-side maturity, yield, disease, seed cost and window |
| Plant early hybrid | Field card → Plant | Field, variety, population, depth | Work order queued with the Apr 10 – May 25 window shown |
| Scout disease | Field card → Scout | Field | Disease pressure report against the hybrid's lower tolerance |
| Watch frost | Field card or Today card | none | Frost-risk forecast for the earlier harvest window |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Expected loss and drydown preview for the earlier window |
| Store or sell | Storage tab / Market desk | Bin or channel, lot | Spoilage risk and settlement preview |
| Review hybrid value | Season review | Season | Did the frost escape save more than the premium cost? |
| Pick a hybrid | Planting dialog → Variety | Searchable picker of corn hybrids, each option showing maturity, yield, disease rating and seed price | One variety per field; the field never accepts a typed hybrid id |
| Set population and depth | Planting dialog → Population / Depth | Population in seeds/ac (bounded, defaulted from the hybrid's recommendation), depth in inches with a step and a soil-moisture hint | Review lists the exact values that will be planted, not the last keystrokes |

## Screens and panels

- **Hybrid comparison card.** Two columns with maturity, GDD to finish, yield ceiling, disease rating, seed cost and planting window; a one-line verdict such as "Best on frost-prone ground; full-season wins on warm, low-risk fields."
- **Frost-risk strip.** A small calendar heat strip on the Field card showing the harvest window and the first-frost probability, with the early hybrid's earlier window highlighted.
- **Field card.** Same corn timeline as field corn but with a frost-escape badge and a disease chip that reads the hybrid's lower tolerance.
- **Planting dialog.** The window ribbon, soil-temperature gate and a clearly worded note when the final planting day is not RMA-backed, plus what that means for coverage.
- **Harvest readiness panel.** Moisture gauge, drydown forecast and a comparison against what full-season corn would still be doing.
- **Season review.** A simple "Was the premium worth it?" card comparing frost loss avoided, yield difference and seed cost.

## Feedback and consequences

- The seed premium appears as a separate line in the planting cost preview and the ledger, never buried in a generic seed total.
- The frost-escape badge must show a date and a probability, not just an adjective.
- A late frost on the early hybrid still hurts; the UI must not imply the hybrid is frost-proof.
- Disease events show the hybrid's higher susceptibility as a factor in the loss explanation.
- The non-RMA final planting day is presented as a coverage caveat with a link to how prevented planting is handled.
- The planting dialog ends in a receipt: the hybrid chosen, the seed premium line, the planted acres, the round spent and the harvest window, with "Plant another field" beside "Done".
- The deal strip sits above the Review button and shows seed cost, premium delta versus full-season, cash after and the earlier harvest date together, so the premium is visible before commitment rather than only after harvest.

## Progression and unlocks

- The early hybrid appears after the player's first corn harvest, as a "try a shorter-season option" suggestion.
- The frost-pocket map overlay unlocks with the first weather lesson.
- Advanced users can pin two hybrids to the same season comparison.

## Failure and recovery

- **Late planting past the early window:** the card shows the lost GDD and the remaining options ("plant full-season instead", "take prevented planting if eligible").
- **Frost before maturity:** the field card explains the stage at frost, the expected loss and the salvage options.
- **Disease outbreak:** the scout report names the disease, the hybrid's tolerance and the treatment window.
- **Insurance mismatch confusion:** a plain-language panel explains what coverage applies and offers the correct next step rather than a silent reduction.
- **Machine mismatch or wet grain:** identical rollback and recovery to field corn.

## Workers and automation

- The earlier harvest window can collide with the full-season corn crew; the scheduler shows the conflict and offers a custom crew or a later slot.
- Automation reminders can be set for the frost window and the disease scouting window.
- The AI cockpit can run a "compare two hybrids" job that reports back in the season review format.

## Accessibility and comfort

- The hybrid comparison table is keyboard navigable and reads row by row in a screen reader, with the trait name and both values spoken together.
- The frost strip has a text alternative ("First frost likely Oct 2; early harvest window ends Oct 15").
- Color-coded risk is always paired with a label and a number.
- Units (days, bu/ac, °C, $) are consistent with the rest of the crop screens.
- The planting dialog keeps its keyboard path complete: Tab reaches the variety picker, population, depth and Review in visual order, Escape closes with a discard guard on unsaved input, and focus returns to the Plant button on the Field card.
- At 360 px the comparison card stacks into two labelled rows (trait, then full-season value, then early-hybrid value) instead of a two-column table that scrolls sideways, and all targets are at least 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has grown field corn once and can read a stage timeline, a moisture gauge and a seed cost line.
- **Likely misconception:** earlier maturity means free yield. The hybrid comparison card shows the 96% yield ceiling and lower disease tolerance beside the −8 day maturity.
- **First success:** compare the two hybrids on one field, plant the early one inside the Apr 10 – May 25 window, and watch the frost-risk strip shift its harvest window forward.
- **Teaching order:** what a hybrid is, maturity versus yield, the seed premium, the frost-escape window, disease tolerance, the non-RMA caveat, the season review.
- **Safe practice:** the season-review "Was the premium worth it?" card replays the choice with no penalty, and a test field can carry both hybrids.

## Usability risks

- **Reading "early" as frost-proof** - prevention: the frost badge shows a date and a probability and the guide says a late frost still hurts; recovery: the frost event explains stage, loss and salvage options.
- **Missing the non-RMA final planting day** - prevention: the planting dialog words the caveat plainly with a coverage link; recovery: a panel explains what applies and offers the next step.
- **Burying the seed premium in a generic seed total** - prevention: the premium is its own line in the cost preview and ledger; recovery: the season review reconciles it against frost loss avoided.
- **Planting past the early window** - prevention: the window ribbon shows the lost GDD; recovery: the card offers full-season planting or prevented planting when eligible.
- **A frost-risk estimate read as a guarantee** - prevention: the strip labels the first-frost figure as an estimate with its source and shows the window as a range; recovery: when frost arrives earlier than estimated, the field card says the forecast was wrong, not that the player ignored a warning.
- **A missing maturity figure read as zero days** - prevention: if a hybrid trait is not published, the comparison cell says "not published" rather than 0 or a blank; recovery: the guide links to what the trait means and which hybrids do publish it.

## Emotional experience and pacing

- **Before:** a gambler's curiosity - is the shorter season worth the premium?
- **During:** a slow-building watch as the early stand runs ahead of full-season corn and the frost strip darkens.
- **After:** clarity either way: the escape was genius, or the frost arrived first and that is a lesson, not a cheat.
- **Peak and ending:** the frost-risk strip near the harvest window is the peak; the season review's premium verdict is the ending. Remove the feeling that the hybrid choice was a lottery ticket.

## Juice and feedback moments

- **Hybrid comparison locks in** (level 1): the two columns settle with the verdict line highlighted; reduced motion: the verdict line appears; sound: none.
- **Frost escape** (level 3): the first-frost marker slides past the harvest window and the field badge flips to "escaped"; reduced motion: the dates and badge text update; sound: opt-in soft chime.
- **Season review verdict** (level 2): frost loss avoided, yield difference and seed cost count into one net line; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does the −8 day advantage read clearly on the calendar, or does it need a "days before frost" counter?
- Is the 96% yield penalty noticeable in one season, or only across several?
- Should the comparison card ever recommend the early hybrid, or always stay neutral?

## Acceptance criteria

- [ ] A student can explain in one sentence why they would or would not pay the early-hybrid premium after one season.
- [ ] The planting dialog shows the earlier window, the seed premium and the non-RMA caveat before commitment.
- [ ] The frost-escape benefit appears as a dated risk comparison, not a cosmetic badge.
- [ ] A frost event on the early hybrid produces a clear loss explanation and recovery options.
- [ ] The season review reconciles frost loss avoided, yield difference and seed cost.
- [ ] The hybrid's disease susceptibility visibly affects at least one scouting or loss message.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] The planting dialog never shows a raw hybrid id, a tool name or JSON; the picker offers named varieties and the chosen one reads back in words on Review.
- [ ] Population and depth are bounded, unit-labelled and defaulted from the hybrid, and an out-of-band value is explained at the field instead of silently clamped.
- [ ] Before Review, the dialog shows the seed premium delta, cash after planting and the earlier harvest window side by side; after planting, a receipt repeats them.
- [ ] The frost-risk strip labels its probability as an estimate and a missing hybrid trait reads "not published", never zero.
- [ ] A test names the behaviour: choosing the early hybrid moves the harvest window forward in the preview and the receipt.

## Core dependencies (out of scope)

- The actual GDD accumulation, frost dates and hybrid trait values in the crop catalog.
- The disease and yield model that turns the hybrid's ratings into bushels.
- Insurance and prevented-planting rules; the UI can explain them but cannot invent coverage the engine does not model.
- Market pricing for the earlier harvest window.
