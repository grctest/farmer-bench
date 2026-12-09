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

## Core dependencies (out of scope)

- Per-field work-order gating from entrance condition is engine-owned.
- The asset list and paused-work-order list must be exposed in the observation or session view.
- Storm damage and NAV pricing come from the engine.
- The 180-day inspection clock and seeded risk are engine rules.
- Resume-on-repair must be engine state, not a browser assumption.
