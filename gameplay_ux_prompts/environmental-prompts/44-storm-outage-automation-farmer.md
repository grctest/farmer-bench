# Storm outage automation farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/44-storm-outage-automation-farmer.md`. Focus: the Guided Farm night of a grid outage - what the generator carries, which automation rules step aside, and the morning receipt.

## Player fantasy

It is 2 a.m., the grid is gone, and the farm is a list of loads. You want the generator to carry the critical ones, the standing rules to step aside in the right order instead of milking in the dark, and a morning receipt that tells you exactly what ran, what skipped and what it cost in fuel.

## Goals

- **One power card:** grid up or down, the cause, the outage day count against its maximum, generator kW against load, fuel in litres and reserve hours.
- **An honest outage report:** bounded by the engine's maximum length, with no silent extension from reporting again.
- **Fuel that means something:** the generator burns fuel each night and actually keeps the critical load on.
- **Automation that yields safely:** standing rules skip when the grid is down and say why.
- **Compound storms:** a campaign adds real outage steps, not a notice.
- **A clean recovery:** power returns, rules resume in order, and every litre is accounted.
- **Learn continuity:** the season recap shows protected value against fuel and losses.

## Where it appears

- **Guided Farm:** the Power panel and Night card - an outage banner, a generator card with kW and fuel, a load list with critical tags, the automation list with state chips, the night ledger, and the recovery receipt.
- **Manual:** `get_power_status`, `get_machinery_status` and `report_grid_outage` forms; the outage is a bounded state, not a free-text note.
- **AI cockpit:** the night job's power reads, the outage report, the skipped rules and their reasons.

## Core loop

1. **Notice** the outage banner: grid down, cause, day count and the generator's reserve hours.
2. **Choose** to refuel, wait, or check which automations will skip tonight.
3. **Confirm** an outage report or a refuel after a preview of the bounded window and the cost.
4. **See** the night ledger in the morning: fuel burned, loads carried, rules skipped, rules completed.
5. **Plan** recovery: resume rules in order, top up fuel, and read the receipt against the grid return.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check power | Power panel | - | Grid state, generator kW, fuel and reserve |
| Report an outage | Outage banner | Cause note | A bounded outage entry with its day count |
| Refuel the generator | Generator card | Litres | Fuel posted to the ledger, reserve recalculated |
| Read the reserve | Generator card | - | Hours at the current load, labeled estimate |
| Review automation rules | Automation list | Rule | State, last run, skip reason |
| Resume a rule | Automation card | Rule | Rule returns to the queue after recovery |
| Read the night ledger | Night card | Night | Fuel, completed tasks, skipped tasks |

- Refuel litres are a bounded number (tank capacity as max) with the unit chip, a stepper, and the reserve hours after shown live; the price per litre and total cost sit on the same row.
- The cause note on an outage report is a short select of known causes plus an optional note, not free text that changes the outcome; the report button states that the outage is already bounded before it is pressed.
- The rule row's state chip expands into a plain sentence ("skipped: no grid power, will resume when power returns"), never a code or a bare icon.

## Screens and panels

- **Outage banner:** grid state, cause, day count against the maximum and a one-line "what still has power".
- **Generator card:** kW against current load, fuel in litres, reserve hours at this load, and a refuel button with the price.
- **Load list:** each critical system (pumps, ventilation, milking, cold store) with a critical tag and whether it is carried.
- **Automation list:** one row per rule with a state chip - running, skipped, paused - and the reason in plain words.
- **Night ledger:** a per-night table of fuel burned, tasks completed and tasks skipped, with links to the affected entities.
- **Recovery receipt:** grid return time, fuel used, rules resumed, and anything that was lost.
- **Empty state:** "The grid is up and every rule is running. The generator is on standby with its reserve shown."

## Feedback and consequences

- **Before commitment:** the outage's bounded length, the fuel cost of the refuel, and the reserve hours at the current load - all labeled as estimate or posted.
- **After commitment:** the night ledger lines, the skip reasons, and the recovery receipt with fuel accounted.
- **Warnings:** reserve below the night, a critical load not carried, a rule that has been skipped several nights.
- **Never hide:** that reserve hours are an estimate at the current load, that reporting during an outage does not add days, or that a rule was skipped rather than failed.
- **The deal is visible before commitment:** the refuel dialog shows litres, price, total cost and reserve hours after; the outage report shows the bounded window and the remaining days.
- **In-dialog receipt:** refuel and outage reports each end in a receipt - litres posted, reserve recalculated, or the day count unchanged with the reason - before the dialog closes.

## Progression and unlocks

- **New player:** one generator, one rule and a short outage; the banner and the reserve carry the lesson.
- **Mid game:** critical loads, a longer storm and a rule that must be resumed in order.
- **Later:** solar or battery support, compound campaigns, and a continuity summary that prices a protected night.

## Failure and recovery

- "The generator is out of fuel and the reserve is zero." -> Refuel, and show which loads dropped first.
- "This rule is paused because the grid is down. It will resume when power returns." -> Resume from the card after recovery.
- "This outage is already at its maximum length. Reporting again does not extend it." -> Say it plainly and show the remaining days.
- "The engine has no fuel reading for this generator." -> Show "Fuel unavailable" with the reason, never a guessed reserve.

## Workers and automation

- Generator checks and refuels are work orders: the card shows the machine, the operator and the shift.
- Automation rules belong to the player: each one can be read, paused and resumed, and a skip never hides its cause.
- During a campaign, the playbook steps appear in the queue with the storm step that triggered them.

## Accessibility and comfort

- Keyboard path: banner -> generator -> automation list -> night ledger, with the refuel dialog trapping focus.
- The outage state is icon, text and pattern, never a red banner alone; no flashing during a storm.
- Fuel is shown in litres and reserve in hours; estimates are tagged and visually distinct from posted fuel.
- Reduced motion: the reserve gauge steps between values instead of animating a drain.
- Plain copy: "grid", "reserve", "load" and "skip" are explained on first use.
- The refuel dialog is keyboard complete: the stepper takes arrows, Enter does not submit, Escape closes with focus back to the generator card, and the confirm is a named button.
- At 360 px the load list and automation rows stack with no horizontal overflow, each chip is at least 44 px tall, and the state chip's accessible name matches its visible words (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** Some farm systems need electricity, and a generator burns fuel to make it.
- **Likely misconception:** "An outage only means the lights." The load list exists to show that pumps, ventilation, milking and the cold store are on the same wire.
- **First success:** surviving one night with the critical loads carried and the ledger explaining the fuel.
- **Teaching order:** grid state -> load list -> generator -> fuel and reserve -> automation skip -> recovery.
- **Safe practice:** a practice outage on a short night, with the reserve shown and the rules resumable.

## Usability risks

- **The reserve is assumed infinite** - prevention: hours at the current load are always on the generator card; recovery: refuel is one action away.
- **Reporting an outage again is thought to help** - prevention: the banner says the outage is already bounded and shows its remaining days; recovery: the day count never moves backwards.
- **A paused rule is blamed on a bug** - prevention: the state chip says "skipped: no grid power"; recovery: the rule card links to the power panel.
- **Fuel litres and reserve hours are confused** - prevention: both are labelled with their unit and their relationship; recovery: the night ledger shows litres burned against hours carried.
- **A missing fuel reading reads as empty** - prevention: "Fuel unavailable" with the reason, and the reserve gauge shows an unknown state rather than zero; recovery: the generator check order fills the reading.
- **The refuel dialog traps the player mid-storm** - prevention: Escape and Cancel both close it before the cost posts, with focus returned; recovery: the night ledger records anything that did post.

## Emotional experience and pacing

- **Before:** quiet confidence in the system and the generator.
- **During:** alertness as the reserve drains and the rules drop away one by one.
- **After:** relief when the grid returns with the critical loads intact, or urgency when something was lost.
- **Peak and ending:** the peak is dawn with the cold store still running; the ending is the recovery receipt. Remove vague dread - every night has a ledger.

## Juice and feedback moments

- **The grid drops** (level 2): the banner turns to outage with cause and day count, and the generator card wakes; reduced motion: static state change; sound: one low tone, opt-in.
- **The generator carries the night** (level 2): the reserve gauge steps down calmly and each carried load keeps its check; reduced motion: static values; sound: a quiet hum, opt-in.
- **Power returns** (level 3): the banner clears, the rules resume in order and the reserve settles; reduced motion: final states; sound: one soft click, opt-in.

## Open questions

- Should outages be random, seasonal or story-driven, and how much warning should the player get?
- How much electrical detail is fun before the load list becomes a spreadsheet?
- Can the player choose which loads are critical, or is that an engine policy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The power card shows grid state, generator kW, fuel in litres and reserve hours.
- [ ] An outage is bounded, and reporting again during it does not extend it.
- [ ] A skipped automation names the outage as its reason.
- [ ] Recovery accounts for every litre and resumes the rules in order.
- [ ] A compound campaign outage step is visible in the queue.
- [ ] No raw tool name, JSON or rule id appears on a player surface; refuel and outage reports show the deal - cost, reserve after, bounded window - before commitment and each ends in a receipt.
- [ ] Litres and hours are bounded, unit-labelled and defaulted (a safe refuel amount), and an unpublished fuel reading is "unavailable", never zero.
- [ ] Automation rows explain a skip in plain words, and resuming a rule is one keyboard-reachable action with its result visible.
- [ ] The power panel and refuel dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a refuel raises reserve hours by the posted litres, reporting again during an outage leaves the day count unchanged, and a rule resumes after recovery.

## Core dependencies (out of scope)

- The outage model, its maximum length, fuel burn, generator capacity and power availability are engine-owned; the UI displays them.
- Automation execution and skip behaviour are engine rules; the UI explains them and never claims a rule ran when it did not.
- Compound-disaster campaigns and incident playbooks are engine content; the UI shows the steps the campaign actually produces.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
