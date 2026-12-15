# Mulcher - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-22-mulcher.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The cover crop has done its job, and you are the one who decides when to stop it. You chop the stand, keep the nitrogen in the system, and leave a clean mat of residue that feeds the next crop. Done in the right order, it feels like free fertility.

## Goals

- Make cover-crop termination a meaningful decision: when to terminate, how much biomass N is on the table, and what residue remains.
- Teach the order effect: mulch before tillage earns an establishment bonus; mulch after the window does not.
- Make the two operations distinct: `mulch` for residue management, `terminate_cover` for ending the cover.
- Keep the mulcher's wear, service, breakdown, repair and lay-up in the same asset page.
- Be honest about calibration: show only what the engine consumes.
- Every termination traceable to nitrogen, residue and the next crop.

## Where it appears

- **Guided Farm:** a "Terminate cover" card when the cover is mature; a **Cover Termination Planner** with biomass N and residue preview; a mulch-order tip card; a next-crop benefit card.
- **Manual:** the mulcher in the machinery roster; `mulch` and `terminate_cover` work-order forms; calibration; repair and lay-up forms; the cover-crop panel.
- **AI cockpit:** a termination job view showing the model's timing choice, biomass N booked, residue, and the following crop's establishment bonus.

## Core loop

1. **Notice** - the cover panel shows "Cover: 82% biomass potential - terminate before planting".
2. **Choose** - open the planner; decide terminate now, wait for more biomass, or mulch only.
3. **Adjust** - pick the operation (mulch vs terminate), depth if exposed, and the field.
4. **Confirm** - the preview shows biomass N credit, residue cover, establishment bonus if mulch precedes till, fuel, hours and cost.
5. **See** - the cover ends, the N credit and residue post to the field, and the next planting card shows the bonus.
6. **Continue** - plant, till, or leave the residue to break down.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease mulcher | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead |
| Attach | Mulcher card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Mulch | Field card, plan queue | Field, depth, operator | Work order runs; residue chopped; diesel and hours charged |
| Terminate cover | Cover card, plan queue | Field, operator | Cover state ends; biomass N credit booked; diesel and hours charged |
| Calibrate | Mulcher card > Maintenance | Calibration | Clock reset if live; cost posts |
| Service / repair | Mulcher card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Mulcher card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Mulcher | Private or auction | Proceeds or receivable |

- The operation toggle (Mulch residue / Terminate cover) is the first control and drives which fields and preview lines appear; depth, if exposed, is bounded (in/cm) with a default; field and operator are pickers; calibration is read-only text when the engine has no consumer.

## Screens and panels

- **Cover Termination Planner:** field picker with cover species, biomass estimate, days to planting, trafficability; operation toggle; preview of N credit, residue, establishment bonus, fuel, hours and cost.
- **Cover panel:** stand photo/illustration, biomass meter, N estimate, expected residue after termination, and a "terminate now / wait" recommendation.
- **Order tip:** "Mulch before tillage earns a +2.5% establishment leg. Mulch after tillage and you miss it." with a plan-order shortcut.
- **Mulcher asset page:** condition ring, hours, service due, calibration status (read-only if no live consumer), attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 4.6 m, 8 ac/h.
- **Records:** termination log with biomass N, residue and next-crop outcome.

## Feedback and consequences

- **Before commitment:** biomass N estimate, residue cover, establishment bonus (or the note that the order is wrong), fuel, hours, cost, and a trafficability warning.
- **After commitment:** the cover ends, the N credit appears in the field nutrient panel, the residue meter rises, and the next planting card shows the bonus or its absence.
- **Timing matters:** terminating too early shows a lower N estimate; too late shows a planting-window conflict.
- **Wrong order:** mulching after tillage shows "No establishment bonus - residue came too late" rather than silently withholding it.
- **Immature cover:** "Biomass still building - terminating now gives little N" with a wait option.
- **Wear:** a low-condition mulcher covers fewer acres and leaves a poorer residue mat.
- **The deal before the trigger:** the preview shows the operation, acres, biomass N credit, residue, establishment bonus (or its loss), litres, hours and dollars in one block before confirm.
- **In-dialog receipt:** the result stage seals the job and keeps the settled operation, acres, N booked, residue and cost, plus whether the bonus was earned, with "Plan planting" and "Done".

## Progression and unlocks

- Unlocks with the first cover crop; the first termination is guided with a fixed timing recommendation.
- Later unlocks: timing choice, mulch-vs-terminate, order planning with tillage, calibration awareness, service and repair.
- Knowledge cards: "Covers, N and residue", "Terminate before the window", "Order matters: mulch, then till".

## Failure and recovery

- **Underpowered tractor:** hp comparison and picker.
- **Untrafficable field:** refusal with next window.
- **Missing operator:** queue with assignment shortcut.
- **Grounded or broken mulcher:** out-of-service card, ETA, repair.
- **Immature cover:** warning and wait option, not a silent low-N termination.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-terminated cover, no double N credit, no double fuel.

## Workers and automation

- Mulching/termination is a crew duty with a tractor-operator requirement.
- A cover plan can be queued ("terminate 3 days before planting, then till") and delegated; the queue enforces the order and shows the bonus at stake.
- The AI cockpit shows the model's termination timing, N booked and the downstream crop effect.

## Accessibility and comfort

- Keyboard: operation toggle and field picker are operable; the preview precedes the primary action.
- N and residue are shown as numbers plus a simple bar, not color alone.
- Reduced motion removes the residue animation.
- Units shown (ac, ac/h, kg N, %, h, L, hp, m); money with separators.
- The cover panel has a text summary for screen readers.
- At 360 px the operation toggle, field picker and preview lines stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- The two operations are announced distinctly ("Mulch residue" vs "Terminate cover") and the accessible name matches the visible toggle label.

## Player mental model and learnability

- **Prerequisites:** the student has a cover crop growing and knows it will be ended before the next cash crop.
- **Likely misconception:** mulch and terminate are the same action, or order does not matter. `mulch` manages residue, `terminate_cover` ends the cover, and mulching before tillage earns the establishment bonus.
- **First success:** terminate a mature cover with the guided timing and see the N credit and residue appear on the field.
- **Teaching order:** cover maturity, the two operations, the N and residue preview, order with tillage, then calibration honesty.
- **Safe practice:** a rejected job does not double-terminate or double-charge, and an immature cover warns with a wait option.

## Usability risks

- **Mulching after tillage and losing the bonus** - prevention: the order tip and preview say "No establishment bonus - residue came too late"; recovery: the plan-order shortcut reorders the steps.
- **Terminating an immature cover** - prevention: "Biomass still building - terminating now gives little N" with a wait option; recovery: wait or accept with the low-N estimate shown.
- **Confusing mulch with terminate** - prevention: distinct verbs, icons and results in the work-order form; recovery: the log records which operation ran.
- **Assuming calibration is live** - prevention: calibration shows read-only if the engine has no consumer; recovery: the asset page explains the status.
- **A field greyed out with no reason** - prevention: disabled fields say why ("no cover", "not trafficable", "cover immature"); recovery: the row offers wait or survey.
- **A missing biomass estimate read as zero N** - prevention: an unmeasured cover shows "biomass not measured" rather than 0 kg N; recovery: the panel offers a biomass check.
- **The establishment bonus quietly not applying** - prevention: the preview names the bonus or its absence with the order reason, and the receipt repeats which one happened; recovery: the plan-order shortcut reorders the steps.

## Emotional experience and pacing

- **Before:** timing judgment - is the cover ready?
- **During:** decisive, mechanical work.
- **After:** the pleasant sense of free fertility when the N credit lands.
- **Peak and ending:** the N credit appearing in the nutrient panel is the peak; the next planting bonus card is the ending. Remove the silent loss of a mistimed termination.

## Juice and feedback moments

- **Termination pass** (level 2): the cover stand collapses on the field map and the residue meter rises; reduced motion: instant state; sound: chopper hum, opt-in.
- **N credit posts** (level 2): the nutrient panel counts up the credit; reduced motion: final value; sound: none.
- **Order warning** (level 1): the late-order note appears with the bonus at stake; reduced motion: same; sound: none.
- **Establishment bonus shown** (level 1): the next planting card displays the bonus; reduced motion: same; sound: none.

## Open questions

- Do students naturally mulch before tillage, or does the game need to enforce the order in the plan queue?
- How much N does a cover actually return in the simulation, and is it worth the timing fuss?
- Should the two operations be merged for beginners and split later?

## Acceptance criteria

- [ ] A student can terminate a cover crop and see the N and residue result without reading JSON or a tool name.
- [ ] `mulch` and `terminate_cover` are presented as distinct actions with distinct results.
- [ ] The establishment bonus is previewed when mulch precedes tillage and explained when it is missed.
- [ ] Terminating an immature cover warns about low N and offers to wait.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Calibration appears only if it has a live effect.
- [ ] The termination log persists and is inspectable.
- [ ] Retrying a rejected job does not double-charge or double-terminate.
- [ ] No raw tool name, JSON or id appears on the cover surface; Mulch and Terminate cover are distinct verbs with distinct results and receipts, never aliases.
- [ ] The establishment bonus is previewed when earned and named as missed when the order is wrong, with "No establishment bonus - residue came too late" on the face.
- [ ] An unmeasured cover shows "biomass not measured", not 0 kg N.
- [ ] The deal (operation, acres, N credit, residue, bonus, litres, hours, dollars) is visible before commit, and the receipt records which operation ran and whether the bonus applied.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the mulch-then-till order effect.

## Core dependencies (out of scope)

- The exact biomass-N, residue, establishment-bonus and yield math, fuel burn and cover growth are engine-owned.
- Working width, tractor requirement and operations come from the catalog.
- Whether a mulcher calibration debit has a settlement consumer is engine-dependent; if not, show calibration as read-only status rather than a live dial.
- Repair quotes, downtime and auction economics are engine numbers.
