# Field entrance - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-04-field-entrance.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You have a machine, a crew and a field ready to go - and the last fifty feet stop you. A field entrance is the gate point where the lane meets the field, and when it is rutted, flooded or broken, the whole work order waits. You want the small satisfaction of fixing the bottleneck and watching the job start.

## Goals

- Make the field entrance the visible "last mile" of access: a small asset with a big consequence.
- Show condition, the 180-day inspection clock and the fields and work orders it gates.
- Let the player repair it through a real construct job and see the blocked work order become executable.
- Teach that maintenance is cheaper than a missed planting or harvest window.
- Keep NAV and storm damage honest.

## Where it appears

- **Guided Farm:** `Buildings & works` card, `Roads and access` group, one row per entrance with `Field 7 entrance - condition 71% - inspect in 12 days`. A blocked work order shows a banner: `Field 7 work blocked - entrance needs repair`. The plan queue marks paused entries.
- **Manual:** `More tools` -> `Infrastructure`; asset picker; inspect/repair/construct; service panel listing the field and queued work orders.
- **AI cockpit:** an `Access watchlist` with entrance condition, due day, blocked work orders and the model's calls.

## Core loop

1. The player stages a planting work order and sees it come back paused: `Field 7 entrance is failed`.
2. They open the entrance card; condition is low and the inspection is nearly due.
3. They inspect, get a risk result, and choose `Repair`.
4. They preview machine, crew, days and cost, and see `Will resume: Plant corn on Field 7`.
5. They confirm; the job completes, the plan entry turns green and starts, and the receipt shows the cost against the days saved.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect entrance | Asset card | Asset, crew | Reveals condition and risk |
| Repair entrance | Card or banner | Work order, machine, crew | Restores access |
| Construct improve | Asset card | Job type, machine, crew | Adds condition in steps |
| View blocked work | Banner or card | None | Lists paused work orders |
| Resume work | Banner | Work order | Re-checks access and starts if valid |
| Schedule inspection | Asset card | Day, crew | Queues it |
| Assign crew | Work order | Worker, machine | Binds capacity |

- Repair cost and days are bounded and unit-labelled; the inspection day defaults to the due day and is capped 30 days ahead.
- Machine and crew are pickers; unavailable machines stay listed with a reason, and paused work orders are chosen from a picker, never typed by id.

## Screens and panels

- **Entrance card:** field name, condition bar, due day, overdue chip, status, `Serves: Field 7`, last inspected.
- **Blocked-work panel:** each paused work order with its type, crop, planned day and `Why paused`.
- **Repair sheet:** cost, days, condition after, and the work orders that will resume.
- **Service map:** a field row with an entrance badge and a lane badge, so access bottlenecks are visible together.
- **Receipts:** inspection, failure, storm damage, repair complete, resumed work.
- **Empty state:** "No field entrances yet. Each field needs a safe way in for machines."

## Feedback and consequences

- **Before repair:** the exact work orders it unblocks, not just a condition number.
- **On failure:** banner and Inbox notice; paused work orders keep their place in the queue.
- **On storm:** damage receipt with cap and NAV effect.
- **On repair:** condition restored, work resumed with a visible transition, cost posted once.
- **Warnings:** planting or harvest window, overdue inspection, low condition, storm.
- **No hidden block:** every paused work order names the entrance.
- **In-dialog receipt:** repair keeps condition before → after, cost, days and the exact work orders resumed on screen; the plan entry's pause and resume each get one line.
- **Deal visible before commitment:** the repair sheet names the work orders that will resume and shows machine, crew, days and cost above the confirm.

## Progression and unlocks

- Unlocks with the first field work-order tutorial.
- Later: multiple entrances, a per-field maintenance checklist, and a `Planting readiness` objective.
- Mastery badge: "Repaired an entrance before the planting window closed" and "No blocked work orders for a whole season".

## Failure and recovery

- `Entrance failed - work paused.` Offers repair or alternate field.
- `Insufficient cash.` Gap and alternatives.
- `No machine available.` Queue or reassign.
- `Overdue inspection.` Risk explanation.
- `Pledged asset.` Lien and release path.
- `This repair already completed.` Read-only receipt.
- A rejected repair leaves access and the queue unchanged.

## Workers and automation

- Crew and machine are shown in the work order; the foreman can suggest the shortest repair.
- Automation can pre-check access before a work order is staged and warn early.
- The AI cockpit shows the model's repair and the queue transition.

## Accessibility and comfort

- Status uses text and icon, not colour alone.
- Paused work orders are announced and reachable by keyboard.
- The service map has a list alternative.
- Numbers carry units and separators.
- Reduced motion removes the resume animation but not the state.
- At 360 px the blocked-work panel and the service map list stack without horizontal scroll; `Repair`, `Resume work` and `Choose another field` keep 44 px targets.
- Axe is clean (no serious/critical) on the entrance card and the blocked-work panel; `Why paused` is exposed as text, not a hover-only title.

## Player mental model and learnability

- **Prerequisites:** the student knows a field needs a way in for machines and that a work order needs a field.
- **Likely misconception:** the entrance is cosmetic once the lane reaches the field. The entrance itself gates the work order; the paused entry and banner must name it.
- **First success:** inspect an entrance before its 180-day due day and repair it to resume a paused planting order.
- **Teaching order:** what an entrance is, condition and due day, blocked work orders, repair and resume, maintenance versus a missed window.
- **Safe practice:** one entrance serving one small field lets the first failure pause a low-stakes order.

## Usability risks

- **Not realizing which asset paused the order** - prevention: the paused work order names the entrance in `Why paused`; recovery: the banner offers `Repair entrance` and `Resume work`.
- **Repairing without seeing what resumes** - prevention: the repair sheet lists the exact work orders that will resume; recovery: the plan entry turns green and starts after the job.
- **Waiting for the inspection to be due** - prevention: the due-day chip and low-condition warning appear early; recovery: `Overdue inspection` explains the risk.
- **Losing a paused order in the queue** - prevention: paused entries keep their place and stay visible; recovery: the resume action re-checks access and starts only if valid.
- **The days-saved figure read as settled** - prevention: the receipt labels it `estimate` with the assumption behind it; recovery: the journal keeps the actual days the order was paused.
- **A disabled `Resume work` with no visible reason** - prevention: it says `Entrance still failed - repair first` on its face; recovery: the button links to the repair sheet.

## Emotional experience and pacing

- **Before:** momentum toward planting or harvest.
- **During:** the small frustration of a bottleneck, then a focused fix.
- **After:** satisfaction as the job starts.
- **Peak and ending:** the paused work order turning executable is the peak; the receipt with days saved is the ending.

## Juice and feedback moments

- **Work order pauses** (level 2): the plan entry turns amber with the reason; reduced motion: static entry; sound: none.
- **Inspection** (level 2): condition and due day update on the card; reduced motion: instant; sound: none.
- **Repair resumes work** (level 3): the entry turns green and begins; reduced motion: instant state; sound: engine start, opt-in.
- **Storm damage** (level 2): the cap and NAV line land in one receipt; reduced motion: static; sound: none.

## Open questions

- Does a paused work order teach faster than a failed one?
- Is 180 days so long that students only meet the entrance when it breaks?
- Should the entrance be visible on the field row before it blocks anything?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a field entrance is and why it blocks work orders.
- [ ] The repair preview names the work orders that will resume.
- [ ] A paused work order never disappears or silently fails.
- [ ] The entrance is inspectable on its 180-day clock with condition and due day.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.
- [ ] The repair sheet names the work orders that will resume and shows machine, crew, days and cost before confirm.
- [ ] A paused work order is labelled `paused` with `Why paused`, never silently dropped.
- [ ] A disabled `Resume work` shows its reason and links to the repair path.
- [ ] The days-saved line is labelled an estimate; the receipt shows the actual paused days.
- [ ] A test names the behaviour: repairing an entrance resumes exactly the listed orders.

## Core dependencies (out of scope)

- Per-field work-order gating from entrance condition is engine-owned.
- The asset list and paused-work-order list must be exposed in the observation or session view.
- Storm damage and NAV pricing come from the engine.
- The 180-day inspection clock and seeded risk are engine rules.
- Resume-on-repair must be engine state, not a browser assumption.
