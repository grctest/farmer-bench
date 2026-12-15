# Weather compounding and seasonal legacy - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md`. Focus: how a player reads the sky, acts inside a window, and sees one storm land on the damage of another.

## Player fantasy

You want to farm with the weather instead of against it. You read a forecast that is honestly uncertain, you move before the window closes, and when a second storm hits an already-weakened field you feel the compounding - not a hidden multiplier, but a legible chain from hail to lodged wheat to a closed replant window. And after the season, the field remembers.

## Goals

- **Forecast is advisory:** the band and its confidence are shown, and the forecast never changes the farm by itself.
- **Compound steps land on weakened state:** heat then flood, wind then hail, drought then frost - each step shows the prior damage it builds on.
- **Field-level truth:** soil water, trafficability, ponding, hail swath and frost exposure are shown per field, not averaged away.
- **Windows are real:** a work window closes visibly, and a missed window keeps its consequence.
- **Repairs are records:** a tile blowout or burst pipe posts one repair, and the pond or field remains until it is done.
- **Livestock feel the bands:** heat and cold stress change intake, water and health until they reach the sale gate.
- **Legacy is labelled:** pest pressure, rotation inoculum and perennial yield history carry to later years.

## Where it appears

- **Guided Farm:** the Weather strip, the Field card, the Storm card, the livestock climate card, the Work window planner and the Journal Alerts.
- **Manual:** the weather, field, water and pest read tools with field pickers - brief.
- **AI cockpit:** the seeded weather key, the settlement calls and the labelled forecast intervals - brief.

## Core loop

1. **Notice** a forecast band, a frost warning or a field card already wet from yesterday.
2. **Choose** a work window, a drainage action, herd protection or an early harvest.
3. **Confirm** with the time, the cost and the risk that the window may close early.
4. **See** the actual weather settle against the forecast, and the field or herd update.
5. **Review** what the season left behind: ponding, compaction, pest pressure, a damaged block.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read forecast | Weather strip | Horizon | Band, confidence and work-window suitability |
| Plan work window | Work window planner | Field, operation | Reserves a window if the soil is trafficable |
| Drain field | Field card | Field | Lowers ponding; does not clear compaction |
| Repair tile | Field card | Tile | Posts one repair; the field recovers over time |
| Repair or winterise pipe | Water card | Line | Prevents or fixes a burst with a record |
| Irrigate | Water card | Field, amount | Adds water within the right and the frost gate |
| Protect herd | Livestock card | Pen | Adds bedding or water; reduces stress |
| Replant | Field card | Field, crop | Restores a stand only if the window is open |
| Remove block | Perennial card | Block | Ends the block with its history recorded |
| Choose work window | Work window planner | Operation picker, field picker, day | Marks each day trafficable, marginal or closed from settled soil water, with the forecast band beside it |
| Set irrigation amount | Water card | Field, amount in mm bounded by the water right and the field deficit, defaulted to the deficit | Shows the frost gate and the cost before confirm |

## Screens and panels

- **Weather strip:** today, the band for the next days, confidence, smoke, lightning and the active compound campaign.
- **Compound timeline:** each step of the campaign with the field damage it landed on and the loss it added.
- **Field card:** soil water, pond depth, trafficability, compaction, hail swath, frost exposure and the stand.
- **Work window planner:** operation, field, open and close times, and the reason a window is unsuitable.
- **Herd climate card:** heat index or windchill band, intake, water freeze, bedding and the health effect.
- **Tile and pipe card:** ponding, burst state, repair cost and the one-time record.
- **Pest and perennial cards:** pressure, years since the host crop, block age and yield history.
- **Forecast-versus-fact strip:** the band that was shown beside the weather that settled, so the uncertainty is honest.
- **Empty state:** "No weather events yet. The strip fills as the first day settles."

## Feedback and consequences

- **Before commitment:** the forecast band, the cost of the action and the consequence of missing the window.
- **After commitment:** the settled weather, the field or herd change and the journal line with the event day.
- **Never hide:** a missed window, a compound loss, a ponded field, a repair record or a carried pest pressure.
- **Forecast labelling:** bands are always marked as projections with a confidence, never as mutated state.
- **Duplicate attempts:** "The tile repair is already recorded for this blowout. A second repair will not clear the pond faster."
- **Unavailable numbers:** a field with no published frost exposure shows "not forecast" rather than a false zero.
- **The deal before you commit:** the work-window or herd-protection dialog shows the operation, the open and close times, the cost and the loss if the window closes early, with the forecast band marked as a projection.
- **Receipt in the dialog:** after the action, the dialog shows the settled weather against the band that was shown, the field or herd change and the journal line with the event day; the forecast-versus-fact strip stays visible.

## Progression and unlocks

- **New player:** today's weather and one field, with one work window.
- **Mid game:** hail, frost, ponding and the first compound step.
- **Later:** a multi-year climate regime, pest carryover and a damaged perennial block.
- **Mastery:** the player plans the week around windows and protects what the next storm would finish off.

## Failure and recovery

- "The forecast was a band, not a promise. The storm arrived at the far edge of it." -> Read the confidence next time.
- "Hail crossed the neighbour's field and missed yours." -> The swath map shows why.
- "The tile blew out. The pond stays until the tile is repaired." -> Repair the tile.
- "The pipe was not winterised and burst. The repair posts once." -> Winterise next year.
- "The replant window is closed. A replant will restore a stand but not the lost season." -> Choose a shorter crop.
- "Heat stress cut intake today. The herd does not reset at midnight." -> Protect the herd and check the water.
- Every message keeps the field or herd selected and names the next valid action.

## Workers and automation

- Wet-ground work orders pause with the reason and the next dry window; the queue shows both.
- Tile and pipe repairs are jobs with a crew, a cost and a completion record.
- Automation never acts on a forecast as if it were weather; it acts on the settled day.

## Accessibility and comfort

- Keyboard path: Weather strip -> field -> action -> confirm.
- Bands, warnings and damage are text plus icon; wind and hail never rely on color or animation.
- Units: mm, km/h, degrees, bu, kg, dollars, days; all tabular.
- Reduced motion: the weather animation layer is off; the field change is a number and a sentence.
- Plain words for "trafficable", "swath", "inoculum", "GDD" and "windchill" with first-use tooltips.
- At 360 px the weather strip reads as a day list, not a sideways scroll, and the compound timeline stacks each step with its damage.
- Window rows and Protect herd are at least 44 px, and axe reports no serious or critical violations on the field card and the forecast strip.

## Player mental model and learnability

- **Prerequisites:** weather affects crops, soil and animals, and a forecast is uncertain.
- **Likely misconception:** "Rain is the same as soil water, and the forecast is the weather." The correction: the field card separates rainfall from the moisture profile, and the band is a projection.
- **First success:** catching one work window before a storm and seeing the field spared.
- **Teaching order:** today's weather -> forecast band -> work window -> frost and hail -> ponding and tile -> compound steps -> herd heat and cold -> pest and perennial legacy.
- **Safe practice:** practice mode with the forecast band always shown and a low-stakes replant.

## Usability risks

- **The point forecast is read as certainty** - prevention: always show the band, the confidence and the forecast-versus-fact strip; recovery: open the seven-day table.
- **A loss is blamed on the wrong cause** - prevention: the journal names the weather event and the affected field; recovery: the field history shows each event and its magnitude.
- **A warning arrives after the point of no return** - prevention: warnings count as met only when an action still exists; recovery: the enabling action stays on the card.
- **Trust risk: the compound loss looks arbitrary** - prevention: the timeline shows each step and its prior damage; recovery: the field record itemizes the loss by event.
- **A forecast band is remembered as settled weather** - prevention: the strip keeps the band beside the settled value after the day resolves; recovery: the forecast-versus-fact strip shows the miss.
- **Drainage is assumed to fix compaction** - prevention: the drain row states what it lowers and what it does not; recovery: the field card keeps the compaction value after the pond clears.

## Emotional experience and pacing

- **Before:** calm attention to a forecast.
- **During:** tension as the window narrows and the numbers move.
- **After:** relief or weight depending on the outcome - both honest.
- **Peak and ending:** the peak is the confirmed field result right after a weather pivot; the ending is the legacy card at the next season's start. Remove blame for weather the player could not control.

## Juice and feedback moments

- **Forecast band shifts** (level 1): the band slides with one eased move and tabular numbers; reduced motion: static band and final numbers; sound: none.
- **Field outcome posts** (level 2): the field card settles on the new moisture or stand value; reduced motion: a short text highlight; sound: a soft rain or wind bed, opt-in.
- **Severe warning** (level 2): a calm amber card with the cause and the enabling action; reduced motion: static card with icon and text; sound: one low note, opt-in.
- **Compound storm** (level 3, milestone): the second step lands with the accumulated loss shown; reduced motion: final timeline; sound: a distant rumble, opt-in.

## Open questions

- Which forecast horizon is short enough to act on but long enough to plan?
- Should compound disasters be staggered or simultaneous for teachability?
- Is the swath map or the field card the better teacher of local weather?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forecast is always labelled as a projection and never mutates the farm.
- [ ] A second compound step lands on the prior damage without a reset.
- [ ] Hail, frost and ponding are shown per field, not as a farm average.
- [ ] Tile and pipe repairs post once and keep their record.
- [ ] The frost harvest gate agrees between the field and weather paths.
- [ ] Soil, water, pest and perennial legacy persist into the next crop year.
- [ ] Every planner row separates the forecast band (with confidence) from settled soil state.
- [ ] Irrigation is bounded by the water right and the field deficit, defaults to the deficit and is labelled in mm.
- [ ] The action dialog shows cost and missed-window consequence before confirm, and the receipt shows settled weather against the band.
- [ ] The weather strip and compound timeline fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] No forecast changes the farm by itself; only the settled day mutates it.

## Core dependencies (out of scope)

- Weather generation, climate regimes and the daily seed key are engine truth.
- Soil water, runoff, compaction, pest and perennial models are engine calibration; the UI displays them.
- Hail swaths, frost gates and work-window gates are engine rules; the UI shows their state.
- Forecast confidence and interval coverage are engine outputs; the UI never converts them into certainty.
