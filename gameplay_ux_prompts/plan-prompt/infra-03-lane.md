# Lane - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-03-lane.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

It is the week before harvest and the lane is the only way the combine reaches the field. You want to see the road's condition at a glance, know that it is due for its 150-day inspection, and feel the urgency of fixing it before the machines are needed. A lane is not glamorous; it is the difference between a harvest day and a stuck tractor.

## Goals

- Show lane condition, inspection clock and overdue risk as clearly as a field's crop stage.
- Make the access consequence concrete: a failed lane blocks machinery and field work.
- Tie maintenance to the farming calendar: inspect and repair in the quiet window, not during harvest.
- Make repair a work order with crew, machine and time, and make the reopening visible.
- Let a student reason about cost versus the value of access.

## Where it appears

- **Guided Farm:** `Buildings & works` card, `Roads and access` group. The lane row shows condition and `Inspect in N days`, with a `Field access` chip. A blocked-work-order banner names the field and the lane. The `Deadline wall` includes the inspection day.
- **Manual:** `More tools` -> `Infrastructure`, asset picker, inspect/repair/construct, and a service panel listing fields reached.
- **AI cockpit:** an `Access watchlist` with lane condition, due day, fields blocked and the model's calls.

## Core loop

1. The player sees `Lane L-2 - condition 48% - inspect due in 6 days` and checks the fields it serves.
2. They try to start a field work order and see it blocked: "Field 5 cannot be reached: lane L-2 has failed."
3. They inspect, see the risk, and decide to repair now rather than after the rain.
4. They preview the construct job, assign a tractor and crew, and confirm.
5. The job finishes; the lane reopens, the queued work order becomes executable, and the receipt shows cost versus lost days.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect lane | Asset card | Asset, crew | Reveals condition and failure risk |
| Repair lane | Asset card or blocked banner | Work order, machine, crew | Restores access after the job |
| Construct improve | Asset card | Job type, machine, crew | Adds condition in steps |
| Schedule inspection | Asset card | Day, crew | Queues it |
| View served fields | Asset card | None | Map/list of fields and work orders affected |
| Assign crew | Work order | Worker, machine | Binds capacity |
| Queue field work | Blocked banner | Work order | Holds the job until access returns |

## Screens and panels

- **Lane card:** id, condition bar, due day, overdue chip, `Serves: Field 5, Field 6`, last inspected, and a small calendar marker.
- **Blocked-work banner:** field, work order, lane, and `Repair lane` / `Queue work` / `Choose another field`.
- **Repair sheet:** machine, crew, days, cost, condition after, and `Days of access this restores`.
- **Service panel:** each field with `reachable` or `blocked`, and the work orders waiting.
- **Calendar view:** inspection due and planned repair against planting and harvest windows.
- **Receipts:** inspection, failure, storm damage, repair, NAV.
- **Empty state:** "No lanes yet. Lanes let machines reach fields. Add one from the Shop."

## Feedback and consequences

- **Before repair:** cost, time, the fields it reopens and the queued work it unblocks.
- **On failure:** Inbox notice, card red, banner on the field, and the queued work order clearly paused, not failed.
- **On storm:** damage receipt and cap; if the lane is protected, the reduction is shown.
- **On repair:** access restored, queued work resumes, NAV recovers, one cost line.
- **Warnings:** harvest window approaching, lane overdue, low condition, storm forecast.
- **Never silent:** the player can always trace "why can't I work this field?" to this card.

## Progression and unlocks

- Unlocks with the first field access tutorial.
- Later: multiple lanes, a route map, and a `Harvest readiness` checklist that includes lane condition.
- Mastery badge: "Never lost a harvest day to a failed lane" and "Repaired a lane in the off-season".

## Failure and recovery

- `Lane failed - field work paused.` Offers repair, queue or alternate field.
- `Insufficient cash.` Shows the gap and alternatives.
- `No machine.` Offers queue or another machine.
- `Overdue inspection.` Explains the higher risk.
- `Pledged asset.` Names the lien and release path.
- `Damage already applied.` Read-only receipt.
- A rejected action changes no access, cash or work order.

## Workers and automation

- Crew and machine requirements are visible; a `foreman` can suggest the best window.
- Automation can remind before the due day and before harvest; repair needs confirmation.
- The AI cockpit shows the model's decisions and the queued work that resumed.

## Accessibility and comfort

- Condition is a number and a word, not just colour.
- The blocked banner is announced politely to screen readers and is keyboard reachable.
- The calendar has a list alternative.
- Amounts and days use units and separators.
- Reduced motion keeps the access change instant.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a failed lane stops field work.
- [ ] The lane card shows condition, due day and served fields.
- [ ] Repair visibly reopens access and resumes queued work.
- [ ] The blocked banner always names the lane and offers a next action.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Field-access blocking from lane condition is engine-owned.
- The observation projection needs an asset list for the watchlist.
- Work-order pause and resume on access must be engine state, not a UI trick.
- Storm damage and NAV pricing come from the engine.
- The 150-day inspection clock and its risk are engine rules.
