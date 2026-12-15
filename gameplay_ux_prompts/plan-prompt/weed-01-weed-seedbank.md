# Weed seedbank - gameplay UX prompt

> Adapted from `prompts/plan-prompt/weed-01-weed-seedbank.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Every weed you let go to seed is next year's problem, and every clean pass is next year's gift. You want to watch the seedbank meter fall after a good control, feel the jump when weeds escape, and understand that cover crops and rotations are quietly working for you between seasons.

## Goals

- Make the seedbank a visible, bounded soil meter (0-100%) that responds to escapes, control passes and cover.
- Teach the control ladder with real costs and hours: mechanical weeder, row hoe, herbicide.
- Show the multi-season projection as an honest forecast, clearly labelled as advice, not a guarantee.
- Make cross-season persistence visible: choices this year change the pressure you start with next year.
- Tie scouting to action: the field card says what is happening and offers the next tool.

## Where it appears

- **Guided Farm:** `Weeds` chip on field cards, a Weed detail screen, suggestion cards ("Weeds are escaping in Field 2 - hoe or spray this week"), journal and inbox.
- **Manual:** `More Tools` -> `Crops` / `Weeds` for scouting, mechanical weeding, hoeing and spraying; field detail with the seedbank meter and history.
- **AI cockpit:** a `Weed management` job view showing each call, the ladder choice, cost and the seedbank delta.

## Core loop

1. **Scout** the field and read the seedbank meter, the escaped-weed count and the cover chip.
2. **Choose** a tool from the ladder, each with cost, hours and a fit note (mechanic works on small weeds, hoe needs a row crop, herbicide needs a label).
3. **Confirm** with a preview of cost and expected seedbank change.
4. **See** the result: the meter drops, the field visual shows fewer escapes, and the journal records the pass.
5. **Project** the next seasons in the forecast panel and adjust the plan: cover this autumn, rotate next spring.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card | Field | Fresh weed observation and seedbank reading |
| Mechanical weed | Weed screen | Field, crew | Costs per acre, hours, reduces seedbank |
| Row hoe | Weed screen | Field | Costs more, reduces more, row crops only |
| Spray herbicide | Weed screen | Field, product | Fast, costs most, label checks, resistance risk |
| Plant cover crop | Field plan | Field, cover mix | Suppresses seedbank over the season |
| View forecast | Weed screen | Seasons ahead | Advisory multi-season projection |
| View history | Weed screen | - | Passes, costs and seedbank over time |

- **Control specificity:** the pass preview's acres is a read-only figure from the field, cost and hours scale with it, and the tool is a single choice from the ladder table rather than a free-text tool name; the cover-mix picker lists the farm's available mixes with their suppression note.
- **Disabled means explained:** a ladder row that is disabled (wrong crop stage, no row crop, no label) keeps its name, cost and hours visible and states the reason under it.

## Screens and panels

- **Weed card:** seedbank meter with a percentage and a band (`low`, `moderate`, `high`, `severe`), escaped weeds, dominant species, cover chip, resistance chip.
- **Ladder table:** tool, cost/acre, hours/acre, best-for note, availability reason when disabled.
- **Pass preview:** field, acres, cost, hours, seedbank before -> after range, and any label note.
- **Forecast panel:** a 3-season line chart with a table alternative, clearly headed `Forecast - advice only, not a commitment`, and the assumptions in one sentence.
- **History list:** date, tool, cost, seedbank after.
- **Empty state:** "No weeds recorded yet. Scout the field to see the seedbank."

## Feedback and consequences

- **Before commitment:** cost, hours, the seedbank change range and who will do the work.
- **After commitment:** journal line ("Hoe on Field 2: 18 acres, 25,200¢, 10.8 h, seedbank 46% -> 31%"), inbox receipt, meter animation (or instant update).
- **Seasonal:** escapes raise the meter on the Night report ("Weeds escaped in Field 2: seedbank +6%"), cover lowers it.
- **Warnings:** seedbank rising for several days, weeds too large for mechanical control, resistance risk high, cash short.
- **Never hide:** that the forecast is advice, or the cost difference between the three tools.
- **In-dialog receipt:** a pass ends on a receipt stage - tool, acres, cost, hours, seedbank before -> after and the crew - with `Do another tool` or `Done`; escapes reported at Night land in the same receipt style on the field card.
- **Deal visible before commitment:** the confirm button states the deal (`Hoe on Field 2 - 18 acres - 25,200¢ - 10.8 h - seedbank 46% -> about 31%`), with the after value marked as a range.

## Progression and unlocks

- **New player:** the first weeding is guided with the mechanical weeder on a lightly weedy field.
- **Mid game:** the hoe unlocks with the first row crop; herbicide with the first sprayer; the forecast panel after the first full season.
- **Later:** cover crops, resistance management, and mastery badges ("Seedbank below 10%", "A year without a herbicide pass").

## Failure and recovery

- `This tool is out of stage for the crop.` -> shows the stage and the valid tools.
- `The weeds are too large for mechanical control.` -> `Use the hoe` or `Spray`.
- `The hoe needs a row crop.` -> `Choose another tool`.
- `Not enough cash.` -> shows the gap and the smallest pass you can afford.
- `The label blocks this application today.` -> `Check the label` with the reason.
- `You already applied this tool to this field today.` -> `Review today's pass`.
- Each refusal changes nothing and stays in the journal.

## Workers and automation

- Mechanical and hoe passes are work orders with crew, hours and a machine; the crew panel shows them.
- A herbicide pass needs a certified operator; the assignment card explains the certification.
- AI mode: the cockpit shows the ladder choice and the seedbank change the model expected versus what happened.

## Accessibility and comfort

- Keyboard path from field card -> weed screen -> tool -> confirm.
- Seedbank bands use words and icons as well as colour; the meter is also a number.
- The forecast chart has a data-table toggle.
- Units on cost and hours; tabular figures.
- Reduced motion: the meter jumps to its new value.
- Full keyboard path: Tab walks the field card, the ladder rows, the cover picker and Confirm; the ladder rows are buttons, not divs; Escape closes the weed screen back to the field card with focus restored.
- At 360 px the ladder table and forecast panel stack into one column with no horizontal overflow; the tool rows and Confirm keep 44 px targets; axe is clean with the pass preview open.

## Player mental model and learnability

- **Prerequisites:** the student knows weeds compete with the crop and that a field's history carries into next season.
- **Likely misconception:** spraying clears weeds for good. The seedbank meter is the long-term pressure; a spray kills plants but escapes still add seed, and the forecast only advises.
- **First success:** scout a lightly weedy field, run the guided mechanical weeder, and watch the meter drop with the journal line.
- **Teaching order:** scouting and the meter, the three ladder tools with their fit notes, the multi-season forecast, then cover crops and rotation.
- **Safe practice:** the first weeding is guided on a lightly weedy field, so one mistake cannot push the meter into the severe band.

## Usability risks

- **Choosing the hoe or herbicide when the tool does not fit** - prevention: the ladder table marks availability with a reason and a best-for note; recovery: the refusal lists the valid tools for the crop stage.
- **Treating the forecast as a promise** - prevention: the panel is headed `Forecast - advice only, not a commitment` with its assumptions in one sentence; recovery: the history list shows actual seedbank values beside the past forecast.
- **Ignoring escapes between passes** - prevention: the Night report announces `seedbank +6%` and the chip rises; recovery: the suggestion card offers the next tool.
- **Reading the meter colour without the band word** - prevention: bands are named low, moderate, high and severe; recovery: the percentage is always shown with the bar.
- **A ladder tool disabled with an invisible reason** - prevention: each disabled row keeps its cost and hours and says why (`weeds too large`, `needs a row crop`, `label blocks today`); recovery: the row expands to the valid tool for this stage.

## Emotional experience and pacing

- **Before:** quiet worry as the seedbank creeps up.
- **During:** deliberate trade-offs between cost, hours and the tool that fits.
- **After:** satisfaction when the meter falls; honesty when a spray raised resistance instead.
- **Peak and ending:** the meter dropping after a good pass is the peak; the season-end forecast is the ending. Remove shame for a first-season mistake.

## Juice and feedback moments

- **Weeding pass completes** (level 2): the seedbank meter slides down and the escape count ticks to the settled value; reduced motion: the meter jumps to the final value; sound: mechanical rasp, opt-in.
- **Escapes reported at Night** (level 1): the meter rises with an amber flash and the report line; reduced motion: instant value; sound: none.
- **Forecast panel opens** (level 1): the three season lines draw once with the advice label visible; reduced motion: static chart plus the table alternative; sound: none.

## Open questions

- Does the seedbank percentage read as a weed amount or as a soil-health score to a first-year student?
- Is the cost gap between weeder, hoe and spray enough to make the ladder a real choice?
- Should cover crops appear before the first forecast, or after it so the forecast has a lever to show?

## Acceptance criteria

- [ ] A student can scout and reduce the seedbank without reading JSON or a tool name.
- [ ] The seedbank, escapes and cover state are visible on the field card.
- [ ] Each ladder tool shows cost, hours and when it is a good fit.
- [ ] The forecast is clearly labelled as advice and never looks like a settled result.
- [ ] A pass shows its cost and expected change before confirmation.
- [ ] Escapes raising the seedbank are reported, not hidden.
- [ ] Cross-season carryover is visible at the start of the next season.
- [ ] A rejected tool explains why and offers a valid alternative.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] No raw tool name, JSON or field id appears on a player surface; the tool is a ladder row and the field a labelled card.
- [ ] The pass ends on a receipt with cost, hours and the seedbank before -> after; the deal line is on the confirm button with the after value as a range.
- [ ] A disabled ladder row keeps its cost and hours and states its reason in text; a test names the out-of-stage case.
- [ ] The forecast is labelled advice with range values, never a single settled number; a test names that it is not rendered as a commitment.
- [ ] At 360 px the weed screen and forecast have no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Seedbank growth, control and cover coefficients are engine calibration.
- Tool economics and stage legality are engine and catalog rules.
- The multi-season projection is engine advice; the UI renders it as a forecast.
- Resistance feedback from sprays is engine state.
