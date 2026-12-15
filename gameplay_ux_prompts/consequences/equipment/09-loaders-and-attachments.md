# Loaders and attachments - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/09-loaders-and-attachments.md`. Focus: the Guided Farm experience of one skid loader and three attachments - the quick jobs that quietly decide whether a ditch drains, a lane stays open, a fence holds and a field is reachable.

## Player fantasy

You are the farm's handyman with a skid loader and a rack of attachments. You want to feel capable: grading a lane, cleaning a ditch, lifting a pallet, fixing a fence line - and you want to feel the difference between doing it right and doing it fast. A bucket overloaded on a slope, forks used for digging, a ditch cut too shallow before a storm: these are small decisions that become big ones, and you want to see them become big.

## Goals

- **See the baseline**: `skid_loader`, `skid_loader_bucket`, `skid_loader_blade`, `skid_loader_forks` condition, hours, service, fuel reserve, the configured attachment, target infrastructure assets, field state and workers.
- **Name the limit**: 5 L/h, 70 L tank, 1.8 m bucket, 2.1 m blade, 1.2 m forks, the rated load and the construct tasks each attachment is suitable for.
- **Feel the first effect**: a wrong-attachment refusal, an overload wear uplift, a tip hazard, a ditch that does not drain, a compacted field strip.
- **Watch it compound**: wear, fuel draw, breakdown hazard, defect condition on built assets, crop compaction, repair debt and liability.
- **See the spread**: a blocked culvert floods neighbouring fields, a bad lane blocks the harvest entrance, a fence gap lets livestock escape, a storm damages a freshly built ditch.
- **Find it after the year boundary**: loader and attachment wear, asset condition and failure flags, crop damage, defect liabilities.
- **Act on the first warning**: wrong attachment, low fuel, overload, construct defect, storm damage, drainage alert - cause, ids, deadline, action.
- **Recover at a real cost**: reconfigure, refuel and service, repair with parts, rework the construct, inspect and repair the asset, drain and clean up.
- **Face the buyer**: a damaged loader or attachment is discounted; a damaged field or asset affects their value.
- **Reconcile**: fuel, repair, labour, violations, asset condition and NAV once.

## Where it appears

- **Guided Farm:** the Equipment desk loader tile with the attachment rack, the construct job planner (ditch, culvert, lane, entrance, fence), the infrastructure status and drainage status cards, the overload and tip warning, the repair shop and the worker safety card.
- **Manual:** the construct and machinery tool groups - loader picker, attachment picker, asset picker, task picker.
- **AI cockpit:** the job view with the construct call, asset condition deltas, and any refused attachment or overload with its code.

## Core loop

1. **Notice** the loader card and the job list: a drainage alert, a fence gap, a lane that blocks field work, fuel below reserve.
2. **Choose** the attachment and the task - or choose to refuel, service or repair first.
3. **Confirm** with the task, the asset, the load, the expected condition gain or defect, fuel and hours.
4. **See** the asset condition change, the field access update, the journal line and any new defect.
5. **Return**: inspect the asset, clean the ditch, repair the fence, or storm-proof it before the next weather event.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Attach implement | Loader tile > Configure | Attachment | Refuses an unsuitable construct task |
| Construct / grade | Construct planner | Task, asset, field | Applies condition gain; may create a defect |
| Inspect asset | Infrastructure | Asset | Reports condition, defect and due day |
| Repair asset | Infrastructure | Asset | Posts cost and restores bounded condition |
| Clear drainage | Drainage card | Ditch, culvert | Restores flow; lowers flood risk |
| Repair loader | Repair shop | Loader, component | Posts downtime and cost |
| Refuel | Fuel board | Litres | Posts fuel cost |
| Install predator control / fix fence | Infra card | Asset | Lowers escape risk |

- **Control specificity:** the attachment, task and target asset are pickers (each attachment shows its suitable tasks, each asset its condition and the field access it gates), and the task list is filtered to what the attached implement can do.
- **Bounds, units and defaults:** load is a bounded number in t against the rated load with the default the task's expected load; fuel litres clamp to the 70 L tank; the attachment defaults to the last suitable one and an unsuitable pairing is shown as disabled, never hidden.

## Screens and panels

- **Loader tile:** condition, hours, service, fuel versus reserve, attachment stamp, rated load.
- **Attachment rack:** four cards - loader, bucket, blade, forks - each with condition and suitable tasks; an unsuitable task is greyed with the reason.
- **Construct planner:** task (grade lane, cut ditch, set culvert, build fence), target asset, expected condition gain, risk of a defect, fuel and hours.
- **Overload and tip card:** load versus rated load on the current task, and a tip hazard band with the slope if any.
- **Infrastructure status:** per asset - condition, due day, defect, blocked drainage, and the field access it gates.
- **Drainage status:** ditch and culvert flow, blocked flag, upstream fields at risk.
- **Worker safety card:** qualification, fatigue, PPE, rollover risk.
- **Empty state:** "No loader yet. Buy a skid loader and a bucket from the Shop; you will need a construct task and a target."

## Feedback and consequences

- **Before commitment:** task, asset, condition gain estimate, defect risk, load versus rating, fuel, hours - estimates labelled.
- **After commitment:** settled asset condition, defect if any, field access, fuel and hours, journal line.
- **Warnings:** wrong attachment, overload, tip hazard, low fuel, service overdue, defect, storm damage, blocked drainage, livestock escape risk.
- **Never hide:** a construct defect, a compaction effect on the field, a neighbour liability from flooding, or the difference between inspecting and repairing.
- **Deal before commitment:** the construct dialog shows task, asset, condition gain, load versus rated load, tip hazard, fuel, hours, the round cost and cash before → after in one block before Confirm; an unknown figure says "not published", never 0.
- **In-dialog receipt:** the construct, repair and refuel dialogs keep a receipt - settled condition, defect if any, field access, fuel and hours - with "Do another" until dismissed, rather than closing into a toast.

## Progression and unlocks

- **New player:** bucket and one lane job; learn attachment, load and fuel.
- **Mid game:** blade for ditches, forks for pallets, defect discovery, repair.
- **Later:** fence and drainage networks across fields, storm protection, year-boundary asset history, resale.

## Failure and recovery

- "The pallet forks are not suitable for digging. Use the bucket." -> Switch attachment.
- "This load exceeds the rated load. Wear and tip risk increased." -> Lighten the load or split the job.
- "The ditch was cut too shallow. Drainage remains blocked." -> Rework the construct at a cost.
- "A storm damaged the freshly built culvert." -> Inspect and repair; the protection comparison is shown.
- "A fence gap is open and livestock are present. Escape risk is high." -> Repair the fence or install control.
- "The loader has no fuel. Every construct order is paused." -> Refuel.
- Every refusal keeps the loader and task selected and names the next valid action.

## Workers and automation

- Crew bindings show the operator's qualification and fatigue; the rollover safety card refuses an unqualified operator.
- A custom construct contractor is a dated booking with a rate, shown beside the owned loader.
- The plan queue can stage: clear ditch -> inspect -> repair -> storm-proof fence.

## Accessibility and comfort

- Keyboard path: loader tile -> attachment -> task -> asset -> confirm.
- Attachment, overload, defect and drainage are icon plus text with numbers.
- Load in t, fuel in L, condition in %, distance in m, $ with tabular figures.
- Reduced motion: the loader does not animate across the map; asset cards update in place.
- Rated load, tip hazard, defect, culvert and drainage have plain-language tooltips.
- The construct planner and attachment rack fit 360 px with no horizontal overflow; the attachment cards and Confirm are 44 px targets; axe reports no serious or critical violations in the construct dialog.
- Overload, defect and drainage states are icon plus words ("over rated load by 0.4 t", "suspected defect"), so the tip band's tilt is never the only signal.

## Player mental model and learnability

- **Prerequisites:** a loader does different jobs with different attachments; built assets can be defective; drainage protects fields downstream.
- **Likely misconception:** "any attachment can do any job." The rack must show suitable tasks and refuse the rest before dispatch.
- **First success:** grading a lane that was blocking field access and seeing the field become reachable.
- **Teaching order:** attachment and task -> load and tip -> fuel and service -> construct defect -> inspection and repair -> drainage and spread -> storm protection.
- **Safe practice:** practice mode; construct is previewed; an inspection is free; a repair is quoted.

## Usability risks

- **An attachment is used for the wrong job** - prevention: unsuitable tasks are greyed with the reason and the attachment gate refuses; recovery: switch and re-run.
- **An overloaded job is completed as if fine** - prevention: the overload card shows wear uplift and tip hazard before commit; recovery: split the job.
- **A defect is invisible until a storm** - prevention: the asset card shows a suspected defect right after construction and an inspection action; recovery: inspect and repair before the weather event.
- **A flooded neighbour is a surprise** - prevention: the drainage card shows upstream and downstream fields; recovery: the liability is posted with the asset that caused it.
- **An unsuitable attachment is greyed with no reason a player can act on** - prevention: the disabled card carries the reason in text ("forks - not for digging") and a one-click "use the bucket instead"; recovery: the switch keeps the task and asset selected.
- **The condition-gain estimate is read as the settled gain** - prevention: the estimate is labelled until the construct settles; recovery: the receipt shows the settled condition and any defect, with the difference explained.

## Emotional experience and pacing

- **Before:** the can-do mood of a loader and a list of jobs.
- **During:** tactile satisfaction in a clean grade; a jolt of caution on a slope or an overload.
- **After:** pride in a working ditch and lane, or a sober look at a defect.
- **Peak and ending:** the peak is the field opening up after a blocked lane is fixed; the ending is the infrastructure record at year end. Remove carelessness without removing fun: make the load and defect warnings feel like part of the craft.

## Juice and feedback moments

- **Construct completes** (level 2): the asset card's condition rises to the settled value and the field access chip unlocks; reduced motion: final card; sound: a solid earth thud, opt-in.
- **Overload warning** (level 2): the tip band tilts and the wear number rises; reduced motion: static band; sound: one strained creak, opt-in.
- **Drainage restored** (level 3): the ditch flow indicator clears and the upstream field risk falls; reduced motion: final indicator; sound: a soft water rush, opt-in.

## Open questions

- Should the player see the whole drainage network or only the assets they touched?
- How much of the neighbour liability should be visible before a flood?
- Is a loader better taught as a tool or as a worker with a skill?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An unsuitable attachment is refused before dispatch with the task and the reason.
- [ ] Load versus rated load and tip hazard are shown before a construct order.
- [ ] A construct defect is visible on the asset and can be inspected and repaired.
- [ ] Drainage failure reaches field access and neighbour liability through the asset's state.
- [ ] Storm damage posts once per event and the protection comparison is shown.
- [ ] Fuel, repair, labour and violations reconcile once in the ledger.
- [ ] No raw attachment id, task code or JSON appears on a player surface; the attachment and task are named in words.
- [ ] Load, fuel and hours are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The construct dialog shows the deal (condition gain, load versus rating, tip hazard, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".
- [ ] The construct dialog is 360 px overflow-free and axe serious/critical clean, and overload and defect read without the tip band's tilt.

## Core dependencies (out of scope)

- Attachment compatibility, overload wear, tip hazard, construct condition gain, storm damage and drainage effects are engine models; the UI displays them.
- Asset condition, field gates, worker safety and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
