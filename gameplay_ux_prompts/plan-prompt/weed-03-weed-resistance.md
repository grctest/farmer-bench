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

## Acceptance criteria

- [ ] A student can control weeds and see resistance change without reading JSON or a tool name.
- [ ] Each ladder tool shows cost, hours and resistance effect before use.
- [ ] A same-mode streak is warned about before the spray.
- [ ] Under-dosing and tank-mix conflicts are warned about with a fix.
- [ ] A mode at the limit is locked out with an alternative shown.
- [ ] Resistance persists visibly into the next season.
- [ ] The projection is labelled as advisory.
- [ ] The result appears in the journal/inbox and a rejected spray changes nothing.

## Core dependencies (out of scope)

- Resistance increments, trip thresholds and conflict penalties are engine calibration.
- Mode families and product labels are catalog data.
- Tool economics and stage legality are engine rules.
- The cross-season projection is engine advice.
