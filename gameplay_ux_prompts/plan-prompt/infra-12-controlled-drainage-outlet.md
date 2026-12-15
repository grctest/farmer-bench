# Controlled drainage outlet - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-12-controlled-drainage-outlet.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You own the gate between a wet field and the ditch. Over the wet season you hold water back so the soil keeps its moisture and nutrients, then open the gate so the ground dries in time for spring work. Getting that timing right feels like reading the land; getting it wrong costs a work window.

## Goals

- Give each tile-drained field one physical outlet control with two understandable states: free-flowing or controlled (blocked).
- Make the trade-off legible: held water means less runoff and a fuller soil profile, but wetter ground, worse trafficability and tighter work windows.
- Show retention and effective drainage as plain numbers tied to the next field operation, never as a status flag.
- Teach the seasonal rhythm: hold after harvest in wet weather, release before planting and heavy field work.
- Keep it reversible and fair: every change previews its effect and can be undone; a mistake never silently costs a season.

## Where it appears

- **Guided Farm:** a `Drainage outlet` card in the field drawer, an outlet badge on the field card (`Blocked 14 days`), a `Release before planting` suggestion, and an Inbox reminder on the planned release date.
- **Manual:** `More tools` -> `Water` -> `Set drainage outlet` / `Block drainage outlet`; the field status panel lists outlet mode, blocked days, retention and effective drainage.
- **AI cockpit:** a `Drainage` timeline showing each mode change the model made, the retention it saw and the work-window consequence.

## Core loop

1. **Notice** - after harvest the field card shows `Wet: 34 mm available water` and `Outlet: free`.
2. **Choose** - open the outlet card and switch to `Controlled (blocked)`; the preview shows expected retention, the soil-water rise and any trafficability warning.
3. **Confirm** - the action dialog names the field, the mode and the day; nothing else changes.
4. **See** - the badge flips, the retention gauge rises over the next nights, and the work-window ribbon visibly tightens.
5. **Act next** - a suggestion appears: `Release by Day 108 to plant corn on time`; the player opens the outlet and returns it to free flow.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect outlet | Field card -> Drainage | Field | Shows mode, blocked days, retention %, effective mm/day, trafficability |
| Hold water | Outlet card -> `Hold water` | Field, confirm | Blocks the outlet for that field from the next tick |
| Release outlet | Outlet card -> `Open gate` | Field, confirm | Returns the field to free drainage |
| Preview season | Outlet card -> `What if?` | Block day, release day | Shows retention gain, work-window loss and yield risk |
| Set release reminder | Outlet card | Date | Inbox reminder with a `Release now` button |
| View history | Outlet card -> History | - | Journal of mode changes with who did it and why |

- The `What if?` block day and release day are day pickers bounded to the current season with today as the default; the reminder date defaults to the suggested release day and steps a day at a time; the field is a picker by name showing its outlet badge.

## Screens and panels

- **Outlet card:** a small gate diagram (open / closed), the mode switch, `Retention 0% -> 62%`, `Effective drainage 12 -> 4.5 mm/day`, `Blocked since Day 12`, and a one-line consequence: `Field work needs the gate open for 3 dry days`.
- **Retention gauge:** a labelled bar in percent and in millimetres of retained water, with a caption naming what it protects (runoff) and what it costs (trafficability).
- **Work-window ribbon:** the next 14 days as chips - `Plantable`, `Too wet`, `Frozen` - that tighten while the outlet is blocked.
- **Blocked banner:** a persistent strip on the field card while blocked, with `Release` as the primary action.
- **Empty state:** a field without tile drainage shows `No tile system on this field` with a link to the tile drainage action.
- **Records > Water:** outlet history by field and season.

## Feedback and consequences

- **Before blocking:** expected retention, the soil-water rise, the days until the field becomes untrafficable, and the next work-window loss.
- **On block:** one journal line (`Outlet blocked on River Bottom 80, Day 12`); the badge flips and the gauge starts moving on the next night.
- **While blocked:** nightly retention updates, a warning when the field crosses the trafficability limit, and a reminder when planting or harvest approaches.
- **On release:** the gauge drops, the ribbon re-opens, and a receipt says how much water and nutrient loss the hold avoided.
- **Never:** present `blocked` as `protected` when the field is waterlogged; the card states both the benefit and the risk.
- **In-dialog receipt:** blocking or releasing ends on a receipt with the field name, the mode before -> after, the retained millimetres or the avoided loss, the day, and `Hold another field` beside `Done`.
- **The deal before the commitment:** the confirm step shows the current mode, the soil-water level and trafficability now, the expected retention and the next work-window loss on one block, so the player sees what the hold buys and what it costs before pressing.

## Progression and unlocks

- Unlocks with the first tile-drained field, or through the `Water on the land` tutorial.
- Tutorial 1: block the outlet after harvest and watch retention climb. Tutorial 2: release it before planting.
- Later layers: a multi-field outlet dashboard, a seasonal plan (`hold over winter, release by Day 108`), and an automation rule that releases when planting is within seven days and the field is trafficable.

## Failure and recovery

- `This field has no tile drainage.` The dialog offers `Install tile drainage` as the next step.
- `The outlet is already blocked.` The card stays as-is and offers `Release` instead.
- `Cannot block: flood warning active.` Explains why and offers to retry after the warning.
- `The field is too wet to work even with the gate open.` Suggests a drainage repair or a different field.
- A rejected action changes no mode, water or cash, and the reason stays visible on the card.

## Workers and automation

- A `drainage check` duty can be assigned to a farm worker in the crew panel; it appears on the daily plan and its route covers all outlet fields.
- Automation can propose `Release the outlet 7 days before the next planting window`; the player approves or edits the rule.
- In AI mode the cockpit shows the model's block or release decision, the retention it expects, and the work window it is trading against.

## Accessibility and comfort

- Gate state is text plus icon (`Open`, `Blocked`), never colour alone.
- Retention shows as a percentage and as millimetres; drainage as mm/day; both follow the player's unit setting.
- The mode switch is a real toggle with a keyboard path and a focus ring; the confirmation dialog traps focus and returns it to the card.
- Reduced motion keeps gauge changes instant; no essential information is carried by water animation.
- Long field lists are filterable by name and sortable by `blocked days`.
- At 360 px the outlet card, the work-window chips and the preview stack in one column with no horizontal overflow, and the mode switch and `Release` keep 44 px targets.
- Axe is clean with the outlet dialog open (no serious/critical), and the switch's accessible name matches its visible label (`Hold water` / `Open gate`) rather than a raw mode code.

## Player mental model and learnability

- **Prerequisites:** the student knows a tile-drained field sheds water and that planting needs trafficable ground.
- **Likely misconception:** blocking the outlet protects the field. It retains water and nutrients but makes the ground wetter, so the card must show retention and trafficability side by side.
- **First success:** block the outlet after harvest and watch retention climb while the work-window ribbon tightens.
- **Teaching order:** read the outlet badge, hold water, watch retention and trafficability, release before planting, read the release receipt.
- **Safe practice:** a `What if?` preview of block and release dates before the first real change.

## Usability risks

- **Leaving the outlet blocked into the planting window** - prevention: a `Release before planting` suggestion and an Inbox reminder with a `Release now` button; recovery: the blocked banner keeps `Release` as the primary action.
- **Reading `Blocked` as `Protected`** - prevention: the badge and card state both the benefit (less runoff) and the risk (too wet to work); recovery: the trafficability warning explains the limit and the next dry window.
- **Blocking during a flood warning** - prevention: the action checks the warning and refuses; recovery: the dialog offers to retry after the warning clears.
- **A retention estimate read as a promise** - prevention: the preview labels retention as an estimate from the current soil profile and weather, and the gauge shows measured millimetres once nights pass; recovery: if retention comes in lower, the card explains which night drained it.
- **A missing sensor reading treated as a dry field** - prevention: an unpublished soil-moisture value reads `not measured`, never 0 mm, and the trafficability line says when it is unknown; recovery: the card offers a manual field check before the gate is blocked.

## Emotional experience and pacing

- **Before:** curiosity after harvest - the field is wet and the season is done.
- **During:** quiet stewardship as retention rises night by night and the ribbon narrows.
- **After:** a small, earned decision when the gate is opened in time for planting.
- **Peak and ending:** the release receipt showing avoided runoff and nutrient loss is the peak; the reopened work-window ribbon is the ending.

## Juice and feedback moments

- **Outlet blocked** (level 1): the badge flips to `Blocked 14 days` and the gate diagram closes; reduced motion: instant diagram; sound: none.
- **Retention gauge climbs** (level 2): the bar grows in percent and millimetres with a nightly step; reduced motion: value updates without the fill animation; sound: none.
- **Release receipt** (level 3): the gauge drops, the ribbon reopens and the avoided-loss line counts up; reduced motion: final values with a highlight; sound: none.

## Open questions

- Should retention be shown in percent, millimetres or both as the headline?
- How many dry days does the ribbon need before planting feels believable to a student?
- Is a per-field outlet the right unit, or should one gate serve a whole drainage system?

## Acceptance criteria

- [ ] A student can block and release an outlet and explain what each state does to water, trafficability and work windows.
- [ ] The outlet card shows retention, effective drainage and the next field-operation consequence before the player commits.
- [ ] A blocked outlet produces a visible warning when the field becomes too wet to work.
- [ ] The player can set a release reminder and act on it from the Inbox.
- [ ] Rejections are specific and non-destructive; nothing changes on a failed action.
- [ ] Every change appears in the journal and can be inspected later.
- [ ] The AI cockpit shows the model's outlet decisions and their stated reason.
- [ ] No raw tool name, mode code or field id appears on the outlet surface; the field is chosen by name and the mode reads `Open` or `Blocked` in words.
- [ ] Retention, effective drainage and blocked days are unit-labelled (mm, mm/day, days) and follow the player's unit setting; retention is labelled an estimate until measured.
- [ ] The confirm step shows the current mode, soil water and trafficability beside the expected retention and work-window loss, and a block or release ends in a receipt with the mode before -> after.
- [ ] An unmeasured soil-moisture reading renders as `not measured`, not 0 mm, and a test names that behaviour.
- [ ] At 360 px the outlet card and preview have no horizontal overflow and axe reports no serious/critical violations with the dialog open.

## Core dependencies (out of scope)

- The drainage coefficient maths, controlled-drainage retention formula, blowout probability and the work-window and yield effects are engine-owned. This prompt only asks that their outcomes be visible, explainable and honest.
- Tile system design (spacing, depth, cost per acre) belongs to the tile drainage feature.
- Whether the outlet is blocked per field or per drainage system is an engine data-model decision.
