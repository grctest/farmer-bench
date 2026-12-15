# Stone picker - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-23-stone-picker.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The field is stony and the potato crop is coming. You walk the ground, judge whether the stones are over the crop's tolerance, and run the picker slowly across the worst patches. It is patient, physical work - three acres an hour - and you feel every acre you choose.

## Goals

- Make the stone load visible: a field stone class, a crop tolerance ceiling, and a before/after meter.
- Teach that stone picking is selective: it pays where the load exceeds the ceiling and wastes a slow pass where it does not.
- Make the 3 ac/h capacity felt: the picker is slow, so choosing the right field matters.
- Link stone removal to the harvest consequence that is actually modeled (dockage), without overpromising.
- Keep the picker's wear, service, breakdown, repair and lay-up in the same asset page.
- Every pass traceable to the field's stone history.

## Where it appears

- **Guided Farm:** a "Stone load high" card on a field before potato planting or harvest; a **Stone Picking Planner** with a stone survey; a below-ceiling refusal card; a harvest dockage note.
- **Manual:** the picker in the machinery roster; a `stone_pick` work-order form; repair and lay-up forms; the field stone panel.
- **AI cockpit:** a picking job view showing the model's field choice, acres, hours, stone removed and the dockage outcome.

## Core loop

1. **Notice** - the field card shows "Stone load: high (above crop tolerance)" and "3 ac/h - 14 h for this field".
2. **Choose** - open the planner and confirm the stone survey and crop tolerance.
3. **Adjust** - choose the field and any depth/screen settings if exposed.
4. **Confirm** - the preview shows acres, hours, diesel, cost, stone removed and expected dockage improvement.
5. **See** - the stone meter falls, the harvest dockage forecast improves, and the ledger posts.
6. **Continue** - move to the next stony field, or skip fields below the ceiling.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease picker | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead |
| Attach | Picker card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Pick stones | Field card, plan queue | Field, depth/screen if exposed, operator | Work order runs; stone load falls; diesel and hours charged |
| Service / repair | Picker card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Picker card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Picker | Private or auction | Proceeds or receivable |

- The field picker leads with the survey verdict and the hours estimate; depth and screen controls appear only if exposed, bounded with defaults; the operator is a picker.

## Screens and panels

- **Stone Picking Planner:** field picker with stone class, crop tolerance, acres and an hours estimate; depth/screen controls; preview of stone removed, dockage gain, fuel, hours and cost.
- **Stone survey card:** a small field map shaded by stone load, the crop ceiling line, and a plain verdict ("Above tolerance: picking pays" / "Below tolerance: skip").
- **Slow-pass notice:** "At 3 ac/h this field takes 14 h - plan around the window" with the window end.
- **Picker asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 2.4 m, 3 ac/h.
- **Records:** stone-picking log by field with load before/after and harvest dockage.

## Feedback and consequences

- **Before commitment:** acres, hours, diesel, cost, stone removed, expected dockage improvement, and a below-ceiling warning.
- **After commitment:** the stone load updates, the harvest forecast shows less dockage, and the log records the pass.
- **Below ceiling:** "The crop can tolerate this stone load - this pass would cost more than it saves." The player may still force it, and the result is honestly small.
- **Slow pass:** the hours estimate is prominent; the queue shows what else slips.
- **Wear and stone load:** a worn picker on very stony ground shows lower throughput and higher wear in the preview.
- **The deal before the trigger:** the preview shows acres, hours, litres, dollars, stone removed and the expected dockage gain beside the above/below-ceiling verdict, so the 3 ac/h cost is weighed against the saving before confirm.
- **In-dialog receipt:** the result stage seals the pass and keeps the settled acres, hours, fuel, cost and the before/after stone load and dockage forecast with "Pick another field" and "Done".

## Progression and unlocks

- Unlocks before the first potato crop or the first high-stone field; the first pass is guided on a field clearly above tolerance.
- Later unlocks: field selection, stone survey reading, depth/screen settings if exposed, service and repair.
- Knowledge cards: "Stone ceilings", "Why 3 ac/h matters", "Bruising at harvest".

## Failure and recovery

- **Underpowered tractor / missing operator:** plain message and picker/assignment.
- **Wet or frozen field:** refusal with next window.
- **Below the stone ceiling:** warning, not a block; the player can choose, and the outcome is honestly small.
- **Grounded or broken picker:** out-of-service card, ETA, repair.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-picked acres, no double fuel, no duplicate stone change.

## Workers and automation

- Stone picking is a crew duty with a tractor-operator requirement; the crew panel shows hours and skill.
- A picking plan can be queued per field and delegated; the queue shows each field's stone class and expected dockage gain.
- The AI cockpit shows each pass and the harvest consequence.

## Accessibility and comfort

- Keyboard: the planner is fully operable; the primary action follows the preview.
- The stone map has a table alternative and uses labels as well as shading.
- Warning states use icon + text.
- Reduced motion removes map animation.
- Units shown (ac, ac/h, h, L, hp, m, t); money with separators.
- At 360 px the survey card, tolerance line and preview stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- The survey verdict is exposed as text ("Above tolerance: picking pays"), and "Pick stones" matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a stony field is hard on root crops and that harvest can dock for stones.
- **Likely misconception:** picking stones always pays. Below the crop's tolerance ceiling, a 3 ac/h pass costs more than it saves, so the survey verdict must lead the decision.
- **First success:** pick a field clearly above tolerance and see the harvest dockage forecast improve.
- **Teaching order:** the stone survey and tolerance ceiling, the slow-pass time cost, the dockage link, then field selection.
- **Safe practice:** a below-ceiling field warns but can still be forced, with an honestly small result; a rejected pass does not double-pick or double-charge.

## Usability risks

- **Picking a below-ceiling field** - prevention: "The crop can tolerate this stone load - this pass would cost more than it saves"; recovery: the player may still force it and the result is honestly small.
- **Underestimating the time cost** - prevention: the hours estimate and "3 ac/h - 14 h for this field" are prominent, with what else slips; recovery: the queue shows the schedule impact.
- **Expecting a quality gain the engine does not model** - prevention: the dockage link is the only promise; a bruise/blight-quality effect appears only if persisted stone state is consumed; recovery: the harvest report is the truth.
- **Trusting a field with no survey as clean** - prevention: "no stone survey" is shown rather than an implied clean field; recovery: survey before planning.
- **A field greyed out with no reason** - prevention: disabled fields say why ("no survey", "too wet", "frozen"); recovery: the row names the survey or wait action.
- **Reading the dockage gain as guaranteed** - prevention: it is labelled an estimate next to the settled post-pass log; recovery: the harvest report reconciles it.
- **The hours estimate hidden below the fold at 360 px** - prevention: the slow-pass notice stays pinned above the primary button with no horizontal overflow; recovery: the queue shows the schedule impact.

## Emotional experience and pacing

- **Before:** patient assessment - is this ground worth the hours?
- **During:** slow, physical, attentive work.
- **After:** satisfaction of a cleaner field and a better grade forecast.
- **Peak and ending:** the stone meter falling is the peak; the harvest dockage note is the ending. Remove the waste of a long pass that did not pay.

## Juice and feedback moments

- **Stone load falls** (level 2): the field stone meter drops and the dockage forecast ticks down; reduced motion: final values; sound: stone rattle, opt-in.
- **Survey verdict** (level 1): the tolerance line and verdict text settle; reduced motion: same; sound: none.
- **Slow-pass notice** (level 1): the hours chip expands with the window end; reduced motion: same; sound: none.
- **Below-ceiling refusal** (level 1): the skip recommendation appears with the cost comparison; reduced motion: same; sound: none.

## Open questions

- Is 3 ac/h slow enough to make field choice meaningful, or just tedious?
- Do students connect stone picking to harvest dockage without a hint?
- Should the game model a bruise-quality effect, or is dockage enough?

## Acceptance criteria

- [ ] A student can decide whether to pick a field and run the pass without reading JSON or a tool name.
- [ ] The stone load and crop tolerance are shown as a comparable meter.
- [ ] A below-ceiling field is warned, and the result is honestly small if forced.
- [ ] The 3 ac/h time cost is prominent before confirming.
- [ ] The harvest consequence that is actually modeled is visible after the pass.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The picking log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-pick.
- [ ] No raw tool name, JSON or id appears on the picking surface; the field is chosen by name with its survey verdict.
- [ ] A field below the stone ceiling is warned with the cost comparison, and a forced pass reports an honestly small result.
- [ ] "No stone survey" is shown instead of an implied clean field.
- [ ] The 3 ac/h hours estimate and the deal (fuel, cost, stone removed, dockage gain) are prominent before Pick stones, and the receipt keeps the settled before/after.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the dockage-only promise (no quality claim the engine does not model).

## Core dependencies (out of scope)

- The exact stone load, crop tolerance, dockage and fuel math are engine-owned.
- Today stone removal is consumed by harvest dockage; a potato bruise/blight-quality effect should be shown only if the engine actually consumes persisted stone state. Do not promise a quality change the simulation does not model.
- The below-ceiling gate depends on a defined stone load; if the field has no stone data, the UI should say "no stone survey" rather than implying a clean field.
- Working width, tractor requirement and throughput come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
