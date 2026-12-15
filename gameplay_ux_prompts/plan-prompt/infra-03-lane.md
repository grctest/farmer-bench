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

- Repair days and costs are bounded and unit-labelled; the inspection day defaults to the due day and cannot be set in the past.
- Machine and crew are pickers grouped by availability; a machine in use stays listed with `in use until day 12` instead of being hidden.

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
- **In-dialog receipt:** inspection and repair keep condition before → after, new due day, cost and the work orders resumed on screen; the blocked work order's pause and resume each get one line in the plan receipt.
- **Deal visible before commitment:** the repair sheet shows machine, crew, days, cost and the fields it reopens above the confirm; the queue action states which orders it will hold.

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
- At 360 px the lane card and the service panel fit without horizontal scroll; the blocked banner's buttons keep 44 px targets.
- Axe is clean (no serious/critical) with the blocked banner open; the banner's actions name the lane and the field (`Repair lane L-2`).

## Player mental model and learnability

- **Prerequisites:** the student knows machines must reach fields and that a work order needs access.
- **Likely misconception:** a lane matters only when driving. A failed lane blocks the work order itself; the field banner must connect "cannot work" to the lane.
- **First success:** inspect a lane before its 150-day due day and see the served fields list.
- **Teaching order:** condition and served fields, inspect, blocked work, repair and reopen, timing against harvest.
- **Safe practice:** a lane serving one small field lets the first failure pause rather than ruin a harvest.

## Usability risks

- **Discovering a failed lane only when the work order fails** - prevention: the lane card shows condition and due day and the Deadline wall carries the inspection; recovery: the blocked banner names the lane and offers `Repair lane`, `Queue work` and `Choose another field`.
- **Repairing during harvest** - prevention: the calendar view compares the due day with planting and harvest windows; recovery: the repair sheet shows days of access restored.
- **Losing a queued work order** - prevention: the banner states the work order is paused, not failed; recovery: repair visibly resumes the queue.
- **Reading NAV as stable** - prevention: the receipt shows the NAV change on failure and repair; recovery: the journal keeps one line per change.
- **A missing condition or NAV read as zero** - prevention: an absent value shows `Not published` with its reason; recovery: the journal keeps one line per NAV change.
- **The repair sheet confirming with no machine assigned** - prevention: `Confirm` is disabled with `Assign a machine first` on its face; recovery: the picker keeps unavailable machines listed with reasons.

## Emotional experience and pacing

- **Before:** urgency before harvest.
- **During:** focused repair planning with a crew and a clock.
- **After:** the small triumph of a reopened lane.
- **Peak and ending:** the queued work order starting again is the peak; the cost-versus-lost-days receipt is the ending.

## Juice and feedback moments

- **Blocked banner** (level 2): the field and lane names appear together with buttons; reduced motion: static banner; sound: none.
- **Inspection** (level 2): the condition bar moves and last inspected updates; reduced motion: instant; sound: none.
- **Repair complete** (level 3): the lane reopens and the queued work order animates to running; reduced motion: instant state; sound: none.
- **Storm damage** (level 2): the receipt shows the cap and NAV line; reduced motion: static receipt; sound: none.

## Open questions

- Is a failed lane better taught by a paused work order or by a lost harvest day?
- Does the calendar view actually change when students schedule repairs?
- Should the lane card show fields served as a map or a list first?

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
- [ ] The repair sheet shows machine, crew, days, cost and the fields reopened before confirm.
- [ ] The blocked banner names the lane and the field and offers `Repair lane`, `Queue work` and `Choose another field`.
- [ ] A paused work order is labelled `paused`, never failed, and resumes after repair.
- [ ] A missing condition or NAV reads `Not published`, never zero.
- [ ] A test names the behaviour: a failed lane pauses a queued order and the repair resumes it.

## Core dependencies (out of scope)

- Field-access blocking from lane condition is engine-owned.
- The observation projection needs an asset list for the watchlist.
- Work-order pause and resume on access must be engine state, not a UI trick.
- Storm damage and NAV pricing come from the engine.
- The 150-day inspection clock and its risk are engine rules.
