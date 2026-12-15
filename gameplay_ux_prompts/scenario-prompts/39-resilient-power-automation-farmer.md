# Resilient-power and automation farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/39-resilient-power-automation-farmer.md`. Focus: the Guided Farm experience of keeping the farm running through outages - generator, irrigation timers, standing Night rules and carry-over.

## Player fantasy

You are the one who never lets the farm go dark. The grid drops, the transfer switch clicks, the pump keeps running, and nothing critical stops. You want to feel like a quiet operator of a system you understand: fuel in the tank, rules that hold, orders that survive a pause. Your edge is uptime, and the reward is a season with no silent losses.

## Goals

- **Orient**: grid state, generator capacity and fuel, installed load, rule and asset condition, service deadlines and the next enabling tool.
- **Keep power on**: a fuelled generator with a real transfer path, bounded outage days, load coverage and a low-reserve recovery.
- **Automate with rules**: irrigation timers and controllers with threshold bounds, power gates and actual settlement - not just a saved rule.
- **Survive carry-over**: standing rules and assets persist, paused orders revalidate, stale orders cancel with a priced sunk cost, and automation never silently resumes an operator pause.
- **Know your capital**: automation and sensor residuals, haircuts and liabilities in NAV, with no double count.
- **Drill failure**: a failed well blocks irrigation, a failed barn reduces housing, a failed bin increases Night shrink, and a repair restores the exact seam.
- **Reconcile the year**: automation capital, service, fuel, protected yield and avoided shrink against a no-backup control.

## Where it appears

- **Guided Farm:** an Uptime board on the farmstead map with a power strip, a critical-load list, a generator card, automation cards, a carry-over drawer, an infrastructure health list and a "what if the grid drops now?" simulator; suggestion cards before a reserve low or a service due; journal and inbox lines for outages, runs and repairs.
- **Manual:** the operations, infrastructure, scheduler and machinery tool groups - report an outage, refuel, buy an automation asset, set a rule, activate a work order, set resume conditions, inspect and repair - with asset pickers instead of free-text ids; brief here.
- **AI cockpit:** an uptime view listing outage notices, automation runs, carry-over decisions and every rejected call with its code; brief here.

## Core loop

1. **Notice** the power strip: reserve hours, uncovered critical load, a paused rule or a service deadline.
2. **Choose** an action: refuel, install a transfer, repair a well, adjust a timer or resume an order.
3. **Confirm** the preview: cost, hours gained, load covered, what stops if you do nothing.
4. **See** the reserve, coverage and automation state update, and the Night run post its effects.
5. **Plan** the next outage: more fuel, more capacity, fewer critical loads, or a drill to prove it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read power status | Uptime board > Power strip | - | Grid, generator kW, fuel hours, critical load, coverage |
| Buy or refuel a generator | Generator card | Asset, litres | Posts cost and raises capacity or reserve |
| Install a transfer switch | Generator card > Transfer | Asset | Enables automatic load transfer |
| Report an outage | Power strip > Outage | Cause | Opens a bounded outage incident |
| Set an irrigation timer | Automation card | Threshold, amount, window | Creates a standing rule with bounds |
| Activate a controller | Automation card | Asset, order | Binds a work order to an irrigation asset |
| Set resume conditions | Carry-over drawer | Order, condition | Paused work waits for the named condition |
| Resume an order | Carry-over drawer | Order | Revalidates window, resource and conditions |
| Inspect infrastructure | Infrastructure list | Asset | Shows condition and the seam it blocks |
| Repair infrastructure | Infrastructure list | Asset | Restores the blocked function after downtime |
| Read NAV | Finance desk | - | Automation and sensor residuals, haircuts, liabilities |

- Generator, irrigation asset, infrastructure asset and work order are pickers with context (generator with rating and fuel, asset with condition, order with its pause reason), never typed ids; a failed asset is grouped under "Failed" with the seam it blocks.
- Litres is a bounded stepper against tank capacity with a L unit and a "fill the tank" shortcut; timer threshold and amount are bounded numbers with their units (%, mm) and the engine band written under the field; outage days is bounded by the engine maximum.

## Screens and panels

- **Power strip:** grid up or outage with days remaining, generator kW, fuel hours at current load, critical load kW, and coverage as "covered 34 of 40 kW".
- **Critical-load list:** each load with kW, what it protects and whether it is covered; sorted by consequence.
- **Generator card:** rating, fuel, transfer-switch status, condition, service date and low-reserve warning.
- **Automation cards:** rule name, condition, last run, next run, power gate, and a pause reason when paused.
- **Carry-over drawer:** paused orders with age, reason, conditions and the resume or cancel action.
- **Infrastructure list:** wells, pumps, barns and bins with condition, the function they block and a repair action.
- **"What if the grid drops now?" simulator:** coverage, reserve hours and the list of what stops - a dry run with no cost.
- **NAV panel:** automation and sensor capital, residual value, forced-liquidation haircut and liabilities, each bucket labelled.

## Feedback and consequences

- **Before commitment:** cost, hours gained, coverage after the change, and the exact critical systems that would stop.
- **After commitment:** fuel, cash, condition, coverage and the automation state - with the Night effect posted in the journal.
- **Warnings:** reserve below 12 hours, uncovered critical load, a failed pump, a rule paused by power, an order staled by carry-over.
- **Never hide:** which critical systems are uncovered, that coverage is an estimate from nameplate kW, or that a paused rule will not auto-resume.
- **Always separate:** protected value (an estimate) from posted cost (settled).
- **In-dialog receipt:** refuel, transfer install, timer set or repair ends on a receipt stage inside the dialog - capacity or reserve after, coverage after, cash posted, and the Night effect that will follow - with "Do another" for the next outage task.
- **Deal visible before commitment:** every action previews cost, hours gained, coverage after the change and the exact critical systems that would stop, before the confirm button; the "what if the grid drops now?" simulator is a no-cost dry run of the same numbers.

## Progression and unlocks

- **New player:** the grid, one machine and one outage notice.
- **First backup:** a generator and a manual transfer.
- **Mid game:** an automatic transfer switch, irrigation timers and Night automations.
- **Late game:** carry-over survival, failed infrastructure and a NAV decision.
- **Complexity grows by coverage, not by new screens:** the same board answers "what stops?" for one load or six.

## Failure and recovery

- "The generator has 4 hours of fuel at current load and the outage may last 2 days." -> refuel or shed load.
- "No automatic transfer switch: critical loads stop unless you start the generator manually." -> install it.
- "The irrigation timer is paused because the well failed." -> the infrastructure list opens the repair.
- "This work order was paused 5 days and its window closed. Cancel it? $X is sunk." -> cancel or resume with new conditions.
- "The bin is unsafe and grain is shrinking at Night." -> aerate, dry or move it.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Generator checks and refuels are work orders: the board shows who is assigned and what is skipped when nobody is free.
- Standing Night rules run without hands but not without power; a rule whose power gate fails says so.
- A paused order keeps its place in the carry-over drawer; operator pauses never auto-resume, while weather or resource pauses may resume when conditions clear.
- A failed automation asset has condition and a manual fallback; the manual action is always visible.

## Accessibility and comfort

- Gauges always carry numbers and words: "18 h reserve", "34 of 40 kW covered".
- No color-only state: covered, uncovered, paused and failed each carry an icon and a word.
- Units everywhere: kW, kWh, hours, litres and dollars, with tabular figures.
- The simulator is a text list of what stops, not only a diagram.
- Reduced motion removes the gauge drain animation; values are final.
- 8th-grade copy; "reserve", "critical load", "carry-over" and "haircut" are explained on first use.
- Keyboard path is complete: map -> Uptime board -> card -> dialog -> confirm, with the critical-load list navigable by arrows, focus trapped in dialogs and returned to the card on Escape.
- At 360 px the power strip, critical-load list and automation cards stack in one column with no horizontal overflow; generator and card actions are 44px targets; axe is clean (no serious/critical) on the board and an open refuel dialog; each gauge's accessible name matches its visible text ("18 hours reserve"), and covered/uncovered/paused/failed carry words, not colour alone.

## Player mental model and learnability

- **Prerequisites:** the student knows electricity powers machines and that outages happen.
- **Likely misconception:** that an outage only stops lights, or that a saved automation rule keeps running forever. The critical-load list and the pause reasons correct both: power is a chain and automation obeys conditions.
- **First success:** carrying one critical load through a short outage.
- **Teaching order:** read the strip, refuel, survive an outage, install a transfer, set a timer, carry over, repair.
- **Safe practice:** practice mode with a simulated outage and a free simulator; refuels spend real money only after the preview.

## Usability risks

- **Reserve is assumed infinite** - prevention: hours at current load are always shown with a low-reserve state; recovery: refuel or shed is one click away.
- **A paused automation is blamed on a bug** - prevention: every pause names its cause (power, failed asset, operator, window); recovery: the card links to the fixing action.
- **The transfer switch is assumed installed** - prevention: the generator card says "manual transfer" until the asset exists; recovery: the buy/install action is on the card.
- **Trust risk - coverage is treated as a guarantee** - prevention: label it "estimated from nameplate kW", and show actual load; recovery: the post-outage report compares planned and actual coverage.
- **A failed asset's repair action is disabled with no reason** - prevention: a repair that cannot run says why ("needs $400; you have $120" or "parts arrive in 2 days") under the button; recovery: the queue shows the delay and the alternative.
- **A paused order is read as cancelled** - prevention: paused and cancelled are distinct words with distinct icons, and a pause names its cause; recovery: the drawer offers resume with revalidation or cancel with the sunk cost.
- **Reserve hours are read as a promise** - prevention: "at current load" is written beside the hours, and a changed load recomputes the hours visibly; recovery: the outage report shows burn against plan.

## Emotional experience and pacing

- **Before:** quiet vigilance - a system checked, not feared.
- **During:** controlled urgency when the grid drops, then calm as the reserve holds.
- **After:** relief when nothing stopped; a specific worry when something did.
- **Peak and ending:** the peak is an outage survived with every critical load covered; the ending is the season report - uptime, fuel, repairs and protected value. Remove the feeling of helplessness: every stop has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): the strip turns to outage with days and reserve; reduced motion: static strip; sound: one low tone, opt-in.
- **Transfer switch engages** (level 2): critical-load rows turn covered one by one; reduced motion: rows change at once; sound: a single relay click, opt-in.
- **Outage ends** (level 2): the grid returns and the reserve settles; reduced motion: final values; sound: a soft click, opt-in.
- **Repair completes** (level 2): the blocked seam reopens and the paused order flips to ready; reduced motion: final state; sound: one warm mechanical click, opt-in.

## Open questions

- Should outages be random, seasonal or forecast-driven?
- How much electrical detail is fun before the board becomes a wiring diagram?
- Does a no-backup control season teach the value of resilience better than a summary line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Reserve hours and critical-load coverage are visible before an outage night.
- [ ] A transfer switch that is not installed is shown as missing, with the enabling action.
- [ ] A paused rule or order names its cause and the next enabling tool.
- [ ] Carry-over preserves standing rules and cancels stale orders with a priced sunk cost.
- [ ] A failed well, barn or bin visibly blocks its function, and a repair restores it.
- [ ] Automation capital enters NAV once, with haircuts and liabilities labelled.
- [ ] Coverage estimates are labelled as estimates, and any unpublished value shows "unavailable".
- [ ] No raw tool name, engine id or JSON appears on the Uptime board or a dialog; generators, assets and orders are named as the player knows them.
- [ ] Litres, thresholds and outage days are bounded, unit-labelled and defaulted; an out-of-band value explains itself at the field.
- [ ] Reserve hours, coverage and pause reasons sit beside the choice, and protected-value estimates are visually separate from posted costs.
- [ ] An action ends in an in-dialog receipt, and a test names it: installing a transfer switch moves the critical-load rows from uncovered to covered in the simulator.

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules; the UI displays their state and never recomputes them.
- Automation assets, Night rule execution and effects are engine authority; the UI shows what ran and what it changed.
- Scheduler carry-over, resume conditions and stale cancellation are engine authority; the UI explains the decisions.
- Infrastructure failure and repair are engine rules; the UI shows the blocked seam.
- Capital residuals, haircuts, liabilities and NAV are engine and scoring authority; the UI displays both bases.
