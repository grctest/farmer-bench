# Generator auto-transfer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-08-generator-auto-transfer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Be the farm that keeps running when the storm takes the grid: a standby generator and a transfer switch that catch the load, so the milker, the dryer and the barn lights never go dark.

## Goals

- Make resilience visible: grid status, generator capacity, fuel reserve, and which powered machines are riding on backup.
- Teach the reserve: fuel burns each night the generator runs, and a two-night reserve is the warning line.
- Make the outage a drill the player can practice: report the outage, watch the transfer, refuel, recover.
- Distinguish the transfer switch from the plain generator infrastructure asset - the switch is what moves the load.
- Keep the effect honest: the switch itself is notice-only; the payoff is the other machines that keep running.

## Where it appears

- **Guided Farm:** a Power card in the HUD, a Transfer switch card in Holdings, a storm alert, and a "running on backup" badge on dependent machines.
- **Manual:** operations and infrastructure tools to buy/bind/service/sell the switch, refuel, and report a grid outage.
- **AI cockpit:** the model's outage response, fuel management and generator registration calls.

## Core loop

1. **Notice** the Power card: grid up/down, generator kW, fuel L, reserve nights, switch condition.
2. **Choose** - buy the switch, bind `security`, refuel, service, or report the outage.
3. **Confirm** the purchase and see the generator registered at its kW and tank size.
4. **Respond** to a storm: report the outage, watch the backup badge, refuel before reserve is low.
5. **Recover:** grid returns, generator stops, fuel is conserved.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy auto-transfer switch | Machinery > Power | Confirm | Posts capital and cash; registers the standby generator with its capacity and tank |
| Bind `security` rule | Automation card > Rule | - | Ties the switch to the outage response |
| Refuel | Power card | Litres | Raises the fuel reserve |
| Report grid outage | Power card | - | Tells the system the grid is down so backup behavior is honest |
| Service | Automation card | Confirm | Restores condition for the service fee |
| Sell asset | Automation card > More | Confirm | Resale to cash, removed from NAV |

- Refuel is a bounded number (litres from empty to tank capacity, step 1 L, unit L, defaulted to "fill to reserve") showing cost and resulting nights live; Report grid outage is a one-click with an explicit confirm sentence ("mark the grid down for this farm?"); the drill steps are buttons, not a paragraph to read.

## Screens and panels

- **Power card:** grid status lamp with text, generator capacity, fuel gauge with the two-night reserve line, estimated nights remaining, and a list of machines currently on backup.
- **Transfer switch card:** condition, rule chip, last transfer, notice-only explainer ("this switch moves power; it does not produce a product").
- **Storm drill panel:** a practice outage with a step list (report outage -> confirm transfer -> refuel -> restore).
- **Distinction note:** a short card explaining the difference between the generator infrastructure asset and the transfer switch.
- **Empty state:** "No standby power. Storms can stop every powered machine; a transfer switch costs X¢."

## Feedback and consequences

- **Before commitment:** capital, upkeep, generator kW, tank litres, and which machines depend on it.
- **After commitment:** outage events, backup badges on machines, fuel burn lines, reserve alerts.
- **Warnings:** grid down, reserve below two nights, switch worn out, no rule, duplicate purchase.
- **Honesty:** the switch's own effect is notice-only; the UI points to the machines that actually keep running.
- **In-dialog receipt:** Buy, Refuel and Service end with a receipt - cash settled once, litres added and the reserve in nights, or the condition restored - and the Power card keeps the last receipt until the next event.
- **Deal visible before commitment:** the buy preview reads "capital X¢ - generator N kW, tank M L - protects: milker, dryer, barn lights", and the refuel preview reads "40 L = X¢ - reserve 1.2 -> 3.4 nights", so the load and the reserve are on screen before the button.

## Progression and unlocks

- Appears after the first storm outage, or once the player owns powered automation.
- Tutorial beat: "survive one storm without losing the milker".
- Bigger generator capacity and AI cockpit outage history unlock with farm scale.

## Failure and recovery

- "Not enough cash." -> "See finance".
- "No rule is bound; the switch will not respond to an outage." -> "Bind rule".
- "Fuel reserve is under two nights." -> "Refuel".
- "The switch is worn out." -> "Service".
- "The grid is down and backup is insufficient for the load." -> a list of machines that stopped and manual fallbacks.

## Workers and automation

- The switch protects powered automations; the crew panel shows which chores fell back to manual during an outage.
- Upkeep and refuelling are chores; the 0.1 h/day still required is shown.
- AI mode: the cockpit shows whether the model refuelled proactively and reported the outage correctly.

## Accessibility and comfort

- Keyboard path to Power card and dialogs.
- Grid state and reserve use text + icon, never color alone.
- Litres, kW and nights use tabular figures with units.
- The outage drill has a step list usable with a screen reader.
- Reduced motion disables the transfer animation.
- Escape closes the buy, refuel and service dialogs with a discard guard, and focus returns to the Power card.
- At 360 px the grid lamp, fuel gauge and backup list stack in one column with no horizontal overflow; the refuel field and drill buttons keep 44 px targets, and axe is clean with the refuel dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows storms can cut the grid and powered machines stop without electricity.
- **Likely misconception:** the transfer switch generates power. It only moves the load to the standby generator, so the card must say "this switch moves power; it does not produce a product" and the real benefit must be attributed to the machines that keep running.
- **First success:** run the storm drill - report the outage, watch the backup badges, refuel - and recover without losing the milker.
- **Teaching order:** grid dependence, the switch versus the generator, the two-night reserve, the outage drill, then service.
- **Safe practice:** the storm drill is a practice outage with a step list before a real storm arrives.

## Usability risks

- **Confusing the switch with the generator** - prevention: a distinction note and separate cards; recovery: the Power card lists generator capacity and the switch condition side by side.
- **Running out of fuel at night** - prevention: the reserve line at two nights with an alert; recovery: refuel from the Power card is one click.
- **Unbound rule during an outage** - prevention: the rule chip is visible before the storm; recovery: "Bind rule" while the outage banner is up.
- **Overloading the generator** - prevention: the backup list shows the load against capacity; recovery: the stopped-machines list offers manual fallbacks.
- **Estimated nights dressed as settled** - prevention: the reserve reads "(estimate)" until the tank is measured, and the two-night line is a labelled planning guide, not a promise; recovery: the next burn line replaces the estimate.
- **A missing fuel reading read as empty or full** - prevention: an unavailable gauge says "fuel not available" and the reserve line hides rather than showing 0 nights; recovery: the Power card links to the generator asset.
- **A refuel dialog that traps the player** - prevention: Escape closes it, the discard guard names the unsaved litres, and focus returns to the gauge; recovery: the field keeps its last value.

## Emotional experience and pacing

- **Before:** vulnerability - the farm depends on the grid.
- **During:** controlled urgency during the storm - report, transfer, refuel.
- **After:** resilience - the lights and the milker stayed on.
- **Peak and ending:** the moment the backup badge lights on the milker is the peak; the grid-returns recovery is the ending. Remove helplessness - every outage should have a playbook.

## Juice and feedback moments

- **Transfer event** (level 3): the power lamp shifts to backup and the machine badges light one by one; reduced motion: instant badge list; sound: low generator thrum, opt-in.
- **Refuel** (level 1): the fuel gauge rises above the two-night line; reduced motion: instant gauge; sound: none.
- **Reserve warning** (level 1): the gauge turns amber under two nights; reduced motion: same; sound: none.

## Open questions

- Is the drill fun once and boring after, or does it deserve a repeat?
- Do students grasp the two-night reserve as a planning line?
- Should a failed outage ever cost an animal, or only lost production?

## Acceptance criteria

- [ ] A student can buy the switch, bind the rule and respond to an outage without reading JSON or a tool name.
- [ ] Purchase, refuel and service show a preview and confirmation.
- [ ] Outage and fuel events appear in the journal/inbox and are inspectable.
- [ ] The two-night reserve line is visible on the fuel gauge.
- [ ] Machines on backup are listed, and machines that stopped are listed with manual fallbacks.
- [ ] The transfer switch is clearly distinguished from the generator infrastructure asset.
- [ ] The switch's notice-only nature is stated, with the real benefit attributed to powered machines.
- [ ] Power loss and worn condition are recoverable with named actions.
- [ ] Resale updates cash and NAV once.
- [ ] Refuel is bounded by tank capacity, unit-labelled in litres, and previews the cost and resulting reserve nights before confirmation.
- [ ] The two-night reserve line is visible on the gauge, and reserve nights are labelled an estimate until measured.
- [ ] A missing fuel reading says "fuel not available" rather than 0 nights, and the drill step list is usable with a keyboard and a screen reader.
- [ ] The transfer switch's notice-only nature is stated on its card, and the backup list attributes the benefit to the machines that keep running.
- [ ] At 360 px the Power card and dialogs do not overflow horizontally, and axe is clean with the refuel dialog open.

## Core dependencies (out of scope)

- Fuel burn, generator output, power gating and transfer behavior are engine rules.
- Grid outage events come from the environmental/storm system.
- Load calculations come from the automation asset loads.
- Fuel prices are catalog values.
