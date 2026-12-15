# Weed-tool ladder and resistance - gameplay UX prompt

> Adapted from `prompts/plan-prompt/weed-03-weed-resistance.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The same spray, again and again, stops working - and you get to watch it happen. You want to feel like a smart agronomist: rotating modes, mixing wisely, never under-dosing, and keeping the resistance meter low while the weeds stay down.

## Goals

- Make resistance a visible consequence of repeated same-mode spraying, under-dosing and bad tank mixes.
- Show the ladder as a real choice with trade-offs: weeder, hoe, herbicide - cost, hours, fit.
- Warn before a spray that will push resistance, and explain the rotation that avoids it.
- Lock out a mode at the resistance limit, with a path back through other tools.
- Persist resistance across seasons so the player sees the long-term cost of shortcuts.

## Where it appears

- **Guided Farm:** `Resistance` chip on field cards, a Resistance detail card, a spray warning in the action dialog, journal and inbox.
- **Manual:** `More Tools` -> `Crops` for scouting and tools; field detail `Weeds` tab with the ladder and the mode history; spray forms with mode selection.
- **AI cockpit:** a `Weed control` view showing each spray, the mode, the resistance before/after and any warning the model ignored.

## Core loop

1. **Scout** the field and see the dominant weed and its resistance level per mode.
2. **Pick** a tool: mechanical, hoe or herbicide with a chosen mode.
3. **Read** the warnings: same mode three times in a row, dose below label, tank-mix conflict.
4. **Confirm** or change the plan; the preview shows the resistance after.
5. **Review** the season history and rotate before a mode locks out.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card | Field | Species, pressure and resistance reading |
| Use weeder | Weed screen | Field | Costs 800¢/ac, 0.4 h, no resistance |
| Use row hoe | Weed screen | Field | Costs 1,400¢/ac, 0.6 h, no resistance |
| Spray herbicide | Spray dialog | Field, product, dose, tank mix | Costs 2,800¢/ac, 0.1 h, may raise resistance |
| Choose mode | Spray dialog | Mode of action | Shows resistance for that mode |
| View resistance history | Resistance card | Mode, seasons | Chart and table of level per season |
| View projection | Resistance card | Seasons | Advisory trajectory for each mode |

- **Control specificity:** dose is a number input bounded by the product label (min/max from the label, unit chip beside it, default the label dose), the mode is a select over the product's registered modes, and the tank mix is a multi-select of products; each control shows its resistance effect before Confirm.
- **Picker over id:** the product and the mode are chosen by their player names from the catalog, never typed as an id.

## Screens and panels

- **Resistance card:** one row per mode with a level bar, band (`low`, `watch`, `high`, `locked`), trend arrow and last used date.
- **Ladder table:** tool, cost/acre, hours, resistance effect (`none`, `low`, `mode-dependent`), stage legality.
- **Spray dialog warnings:** three stacked chips - `Same mode 3 times in a row`, `Under-dose`, `Tank-mix conflict` - each with a one-sentence explanation and a `Fix` suggestion.
- **History:** seasons of mode use with a stacked bar and a table.
- **Projection panel:** labelled `Advisory projection`.
- **Lock banner:** `This mode is at its resistance limit - it will not be registered for this field this season.` with `Choose another mode`.
- **Empty state:** "No resistance recorded. Every spray is logged here."

## Feedback and consequences

- **Before the spray:** cost, hours, resistance before/after per mode, and each warning.
- **After the spray:** journal line with product, mode, dose, cost, and the resistance delta.
- **Warnings:** same-mode streak, dose below the label, tank-mix conflict, resistance approaching the limit.
- **Never hide:** the resistance cost of a quick herbicide pass versus mechanical control.
- **In-dialog receipt:** a spray ends on a receipt - product, mode, dose, cost and the resistance before -> after per mode - with `Do another pass` or `Done`; a locked mode ends on the lock banner with its alternatives.
- **Deal visible before commitment:** the confirm button states the deal (`Spray Field 2 - mode B - 2,800¢ - resistance B 34% -> 46%`), so the resistance rise is part of the price.

## Progression and unlocks

- **New player:** mechanical weeding first; herbicide arrives with the sprayer.
- **Mid game:** the resistance meter and rotation advice unlock after the first season.
- **Later:** mode families, tank-mix planning, and mastery badges ("A season without resistance growth", "Never sprayed the same mode three times").

## Failure and recovery

- `This mode is at its resistance limit.` -> `Choose another mode` or `Use mechanical control`.
- `The dose is below the label - resistance will increase faster.` -> `Set the label dose`.
- `This tank mix is not recommended - resistance can rise.` -> `Remove one product`.
- `Not enough cash.` -> shows the gap and a cheaper tool.
- `Already applied today.` -> `Review today's pass`.
- Rejections leave the field unchanged and are kept in the journal.

## Workers and automation

- Sprays need a certified spray hand; the assignment card explains the cert and offers `Train` or `Assign another worker`.
- Mechanical passes are crew work orders; the crew panel shows hours and machines.
- AI mode: the cockpit highlights the warning the model ignored, if any.

## Accessibility and comfort

- Keyboard path through the ladder, the mode list and the spray dialog.
- Resistance bands use words, icons and numbers, not only colour.
- Charts have a data-table toggle.
- Units on cost and hours; tabular figures.
- Reduced motion: bars update instantly.
- Full keyboard shortcuts: Tab walks the ladder, mode list, dose input, tank-mix chips and Confirm; tank-mix chips are removable with Backspace; Escape closes the spray dialog back to the field with focus restored.
- At 360 px the resistance card rows and the spray dialog stack into one column with no horizontal overflow; warning chips and Confirm keep 44 px targets; axe is clean with the spray dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a herbicide has a mode of action and that the same spray repeated can stop working.
- **Likely misconception:** the cheap fast spray is always the best control. Resistance rises from repeated modes, under-dosing and bad tank mixes, and a locked mode cannot be registered on that field.
- **First success:** spray once, see the resistance row move, then choose mechanical control for the next pass and watch the trend arrow stay flat.
- **Teaching order:** the ladder, the mode list, the three warnings with fixes, the lock banner, then the season history.
- **Safe practice:** the first spray is guided and the resistance card explains each warning before it can lock a mode.

## Usability risks

- **Repeating one mode until it locks** - prevention: the spray dialog warns on the third consecutive same-mode use with a rotation suggestion; recovery: `Choose another mode` or `Use mechanical control`.
- **Under-dosing to save money** - prevention: the warning chip explains faster resistance and offers `Set the label dose`; recovery: the dose field resets to the label value.
- **Ignoring a tank-mix conflict** - prevention: the conflict chip names the pair; recovery: `Remove one product` keeps the rest of the plan.
- **Reading the projection as a certainty** - prevention: the panel is labelled `Advisory projection`; recovery: the history table shows what actually happened.
- **A mode shown locked without an exit** - prevention: the lock banner says the limit was reached and lists the other modes and mechanical tools still legal; recovery: `Choose another mode` stays one press away.
- **A missing resistance reading read as low** - prevention: an unmeasured mode shows "not measured" and is not drawn at zero; recovery: the first spray of that mode records a reading and the row fills in.

## Emotional experience and pacing

- **Before:** confidence, maybe overconfidence, with the sprayer ready.
- **During:** the tension of a warning chip appearing before confirm.
- **After:** pride when resistance stays flat; a clear lesson when a mode locks.
- **Peak and ending:** spotting the same-mode streak before spraying is the peak; the season review is the ending. Remove any feeling that resistance is a random penalty.

## Juice and feedback moments

- **Spray applied** (level 2): the resistance row for the mode rises and the trend arrow flips; reduced motion: the bar jumps to its value; sound: spray hiss, opt-in.
- **Warning chip appears** (level 1): the chip slides in with a one-line reason and a Fix link; reduced motion: same; sound: none.
- **Mode locks** (level 2): the lock banner states the limit and offers the alternatives; reduced motion: static banner; sound: none.

## Open questions

- Is "mode of action" a term a first-year student knows after the first tutorial?
- Does the lock feel like a fair consequence or a dead end when mechanical tools are not upgraded?
- Should the resistance meter be per field or shared across the farm's weed population?

## Acceptance criteria

- [ ] A student can control weeds and see resistance change without reading JSON or a tool name.
- [ ] Each ladder tool shows cost, hours and resistance effect before use.
- [ ] A same-mode streak is warned about before the spray.
- [ ] Under-dosing and tank-mix conflicts are warned about with a fix.
- [ ] A mode at the limit is locked out with an alternative shown.
- [ ] Resistance persists visibly into the next season.
- [ ] The projection is labelled as advisory.
- [ ] The result appears in the journal/inbox and a rejected spray changes nothing.
- [ ] No raw tool name, JSON or mode code appears on a player surface; the product and mode are named picks and ids live only in hover titles.
- [ ] The dose is bounded by the label, unit-labelled and defaulted to the label dose; a test names that an under-dose keeps its warning until fixed.
- [ ] The spray ends on a receipt with the resistance before -> after per mode; the resistance rise is in the deal line on the confirm button.
- [ ] A locked mode states the limit and keeps its alternatives one press away; a test names the lock banner.
- [ ] At 360 px the spray dialog has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Resistance increments, trip thresholds and conflict penalties are engine calibration.
- Mode families and product labels are catalog data.
- Tool economics and stage legality are engine rules.
- The cross-season projection is engine advice.
