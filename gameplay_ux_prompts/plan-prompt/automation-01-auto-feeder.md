# Auto feeder - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-01-auto-feeder.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Buy a machine that does the morning feed run, then keep it fed, powered and serviced so the herd never goes hungry - a capital decision that pays back in saved hours and better-fed animals.

## Goals

- Make automation a purchase with a reason: it saves 1.5 h of labour a day and still needs 0.5 h of attention.
- Show the nightly job honestly: what it fed, which herd, how much feed came out of inventory, and when it did nothing.
- Teach upkeep: condition falls every night, service is due near 10%, and a worn machine stops.
- Teach power: 3 kW must be available from the grid or the standby generator, or the machine does not run.
- Prevent silent misbehavior: an unbound feeder must not invisibly feed every herd, and a no-op must not claim success.

## Where it appears

- **Guided Farm:** a Machinery card in Holdings, an Automation panel on the farm HUD, a nightly "Farm log" entry, and alerts for service due, no power and no rule.
- **Manual:** operations tools (`buy_automation`, `set_automation`, `service_automation`, `sell_automation_asset`, `get_automation_status`, `get_power_status`) with schema forms.
- **AI cockpit:** the model's automation purchase, rule binding, service and power calls, and each night's execution result.

## Core loop

1. **Notice** the Automation card: "Auto feeder - condition 82%, running, 3 kW, feeds North herd".
2. **Choose** - buy, bind the rule, pick the herd, service, or sell the asset.
3. **Confirm** the purchase or service with a cost preview (capital, annual upkeep, power load, labour saved).
4. **See** the nightly farm-log line: "Auto feeder fed North herd 480 kg from inventory" or "Auto feeder did not run: no power".
5. **Maintain:** service before condition hits zero, and re-check power after a storm.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy auto feeder | Machinery > Automation, or Shop > Equipment | Confirm | Posts capital and cash once; needs at least 40 head on the farm |
| Bind rule | Automation card > Rule | Rule `auto_feeder`, target herd | The feeder only acts for the bound herd; unbound shows "no target" |
| Choose target herd | Rule dialog | Herd picker | Explicit target; prevents feeding every herd by accident |
| Service | Automation card | Confirm cost | Restores condition to 100 for the annual service fee |
| Sell asset | Automation card > More | Confirm | Returns resale value to cash and removes it from NAV |
| Report grid outage | Power card | - | Tells the system the grid is down so backup behavior is honest |

## Screens and panels

- **Automation card:** name, condition bar with a service-due marker at 10%, rule chip, target herd, power load, last run and outcome, labour saved.
- **Rule drawer:** rule picker (irrigation timer, frost heater, auto feeder, security, overnight continuation), target picker, "what this rule does" explainer, and the enabling tool when no matching asset exists.
- **Nightly log:** one line per night, with the amount delivered and any reason it did not run. A no-op says "ran, delivered 0 kg - no feed in inventory".
- **Power card:** grid status, backup generator kW, total automation load, reserve bar.
- **Empty state:** "No automation yet. An auto feeder costs X¢ and needs 40+ head; it saves 1.5 h/day but still needs 0.5 h."

## Feedback and consequences

- **Before commitment:** capital cost, annual upkeep, 3 kW load, 1.5 h/day saved, 0.5 h/day still required, and the current herd size versus the 40-head minimum.
- **After commitment:** nightly log lines, condition changes, service alerts, and the labour line in the crew panel.
- **Warnings:** scale not met, no rule bound, no target herd, no power, condition low, feed inventory empty, duplicate purchase.
- **Honesty requirement:** "applied" must never be shown for a no-op. If nothing changed, the log says so.

## Progression and unlocks

- **New player:** the Automation panel appears once the farm has a herd and the player has seen the crew panel.
- **Mid game:** the first automation purchase is a tutorial beat ("let a machine do the morning feed").
- **Later:** multiple machines per farm, rule templates and the AI cockpit automation view unlock with scale; the 20-asset cap appears as a clear limit.

## Failure and recovery

- "You need at least 40 head for an auto feeder." -> "See holdings".
- "The asset limit (20) is reached." -> "Manage automation".
- "Not enough cash." -> "See finance".
- "No rule is bound, so nothing ran." -> "Bind a rule".
- "No power available. The feeder did not run." -> "Check power / report outage".
- "Condition is worn out. Service it to resume." -> "Service".
- Each rejection is specific, non-destructive and stays in the log.

## Workers and automation

- The machine appears in the crew panel as 1.5 h/day saved and 0.5 h/day still required; the crew assignment shows the residual chore.
- The AI or the player can still feed manually; the machine never removes the manual action from the UI.
- AI mode: the cockpit shows whether the model bound a target, serviced in time and reacted to a power outage.

## Accessibility and comfort

- Keyboard path Holdings -> Machinery -> Automation card -> rule drawer; dialogs trap focus.
- Condition and power use text + bar + icon, not color alone.
- kW, hours and kilograms use tabular figures with units.
- The nightly log is a readable list, not a canvas.
- Reduced motion removes the machine-running animation.

## Acceptance criteria

- [ ] A student can buy, bind, target and service a feeder without reading JSON or a tool name.
- [ ] Purchasing and servicing show a preview and confirmation.
- [ ] Nightly results and service events appear in the farm log and inbox.
- [ ] An unbound feeder visibly does nothing rather than feeding every herd.
- [ ] A no-op night is labelled as a no-op, not as applied.
- [ ] Power loss stops the machine and names the next action.
- [ ] Condition decay and the 10% service-due alert are visible.
- [ ] The 40-head minimum and the 20-asset cap are enforced with clear messages.
- [ ] The labour saved and still required are shown in the crew panel.
- [ ] Resale removes the asset from NAV and returns cash once.

## Core dependencies (out of scope)

- The exact nightly effect (2 kg/head), condition decay, service threshold and power gating are engine rules; the UI displays them.
- Feed inventory and herd capacity come from the livestock and storage systems.
- Grid outage and generator behavior come from the power system.
- Labour-hour valuation is the worker/capacity system's truth.
