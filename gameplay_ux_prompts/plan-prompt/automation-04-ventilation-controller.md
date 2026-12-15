# Ventilation controller - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-04-ventilation-controller.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Keep the animals breathing easy through cold snaps and heat spells with a controller that runs the fans and heaters while you sleep - a comfort machine whose payoff is a healthier herd.

## Goals

- Make barn climate visible: temperature, humidity, heat index and the frost forecast on one card.
- Show the controller's effect as herd health support on frost nights, not as a mystery buff.
- Teach power dependence: 4 kW, and a grid outage without backup means no climate control.
- Teach upkeep: condition wear, 120,000¢ service, 10% service-due alert.
- Bind the `frost_heater` rule explicitly and show when it is unbound.

## Where it appears

- **Guided Farm:** a Machinery card in Holdings, a Barn climate widget, a frost-night alert, and the herd health chip.
- **Manual:** operations tools to buy/bind/service/sell and check status and power; barn climate tools remain.
- **AI cockpit:** the model's controller setup and its frost-night response in the transcript.

## Core loop

1. **Notice** the climate card: barn °C, humidity, frost tonight?, controller condition, power.
2. **Choose** - buy, bind `frost_heater`, service, sell, or adjust manual ventilation.
3. **Confirm** the purchase with cost, power draw and the expected health support.
4. **See** the frost-night result: "Ventilation controller ran - herd health supported" and the herd meter.
5. **Recover** after outages: the log shows what was missed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy ventilation controller | Machinery > Automation | Confirm | Posts capital and cash once; needs 40+ head |
| Bind `frost_heater` | Automation card > Rule | Herd/barn | Enables frost-night climate support |
| Service | Automation card | Confirm | Restores condition for the service fee |
| Sell asset | Automation card > More | Confirm | Resale to cash, removed from NAV |
| Adjust ventilation manually | Barn climate card | Fan setting | Immediate climate change, costs labour |

- Buy, Bind rule and Service share one form grammar: Buy confirms capital, the 4 kW draw against supply, the 40-head check and what the frost-night support does and does not cover; Bind `frost_heater` is a picker of barn and herd (never typed), and Service shows the 120,000¢ fee and the condition it restores.

## Screens and panels

- **Controller card:** condition bar with 10% marker, 4 kW chip, rule chip, target barn/herd, last run, labour saved.
- **Climate widget:** temperature, humidity, heat index, frost-tonight chip, ventilation status.
- **Nightly log:** ran / not run, with the health effect and the reason for any miss.
- **Power card:** 4 kW draw and backup reserve.
- **Empty state:** "No ventilation controller. Barns get too hot or too cold without one; it costs X¢ and needs 40+ head."

## Feedback and consequences

- **Before commitment:** capital, upkeep, 4 kW load, head-count check, and a plain description of the frost-night support.
- **After commitment:** nightly log, herd health meter change, condition updates.
- **Warnings:** heat or frost incoming, no power, worn out, rule unbound, no barn assigned.
- **Honesty:** the health support applies only when the rule and asset actually run; the UI shows the condition.
- **In-dialog receipt:** Buy and Service end with a receipt - cash settled once, the 4 kW load, the condition restored and the next frost night the controller is ready for - and Sell shows the resale line plus the rule it unbound.
- **Deal visible before commitment:** the buy preview reads "capital X¢ + 4 kW of Y kW supply - supports herd health on frost nights when bound and powered" and the service preview reads "120,000¢ - condition 8% -> 100%", so the promise and its limits are on screen before the button.

## Progression and unlocks

- Appears after the player experiences a heat or frost event.
- Tutorial beat: "protect the herd on the next frost night".
- Multiple barns and AI cockpit climate history unlock with scale.

## Failure and recovery

- "You need at least 40 head for a ventilation controller." -> "See holdings".
- "No `frost_heater` rule is bound." -> "Bind rule".
- "No power - ventilation did not run tonight." -> "Check power".
- "The controller is worn out." -> "Service".
- The missed-night consequence is kept in the log.

## Workers and automation

- Crew panel shows 0.75 h/day saved and 0.25 h/day still required.
- Manual ventilation remains available; the controller supplements it.
- AI mode: the cockpit shows whether the model bound the rule and responded to a frost alert.

## Accessibility and comfort

- Keyboard path to the card and dialogs.
- Temperature and status use text + icon, not color alone.
- °C, humidity and kW use tabular figures with units.
- Reduced motion disables fan animation.
- Escape closes the purchase, service and rule dialogs with a discard guard, and focus returns to the controller card.
- At 360 px the climate widget's temperature, humidity, heat index and frost chip stack in one column with no horizontal overflow; the fan setting and dialog buttons keep 44 px targets, and axe is clean with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows barns get hot and cold, animals suffer from both and fans use power.
- **Likely misconception:** the controller is a magic comfort buff. It only helps on frost nights when the `frost_heater` rule is bound, powered and serviced, so the card must show all three states.
- **First success:** bind `frost_heater`, survive one frost night and watch the herd health meter hold.
- **Teaching order:** reading the climate widget, buying and binding, the frost-night effect, then power, condition and service.
- **Safe practice:** it unlocks after the player has lived through a heat or frost event, with manual ventilation still available.

## Usability risks

- **Believing the controller is protecting the herd when it is idle** - prevention: the rule chip and power state sit beside the health effect; recovery: the nightly log says exactly why it missed.
- **Ignoring an incoming frost** - prevention: the frost-tonight chip and alert; recovery: manual ventilation plus a service or bind fix.
- **Overlooking service** - prevention: the 10% service marker; recovery: one-click service.
- **Misreading the health change** - prevention: the +0.5 support is described as herd health support, not a promise; recovery: the herd chip shows the actual meter.
- **A disabled Buy with no visible reason** - prevention: under 40 head or at the cap the button states "Needs 40 head - you have 26" and the same check appears in the preview; recovery: the reason links to the barn or the asset list.
- **A missing health reading dressed as a gain** - prevention: when the herd meter is unpublished the card says "health not available", never +0.5, and the support figure is labelled an estimate; recovery: the herd chip links to the live meter.
- **A rule dialog that traps the player** - prevention: Escape closes it, the unbound chip is the visible reason, and focus returns to the card; recovery: "Bind rule" reopens with the barn preselected.

## Emotional experience and pacing

- **Before:** worry - a cold snap is coming and the barn is exposed.
- **During:** reassurance as the climate widget and controller card stay green through the night.
- **After:** relief that the herd came through, or a clear explanation if it did not.
- **Peak and ending:** the frost-night survival line is the peak; the herd health check in the morning is the ending. Remove anxiety that the machine is doing something invisible.

## Juice and feedback moments

- **Frost-night run** (level 2): the climate widget settles and the herd meter ticks up with a "health supported" line; reduced motion: instant values; sound: none.
- **Rule binding** (level 1): the `frost_heater` chip locks onto the card; reduced motion: instant; sound: none.
- **Heat/frost alert** (level 1): the alert card appears with the forecast and a next action; reduced motion: same; sound: none.

## Open questions

- Does the climate widget teach humidity and heat index, or is one number enough?
- Do students understand "health support" as different from treatment?
- Should a missed frost night ever cost an animal, or only health points?

## Acceptance criteria

- [ ] A student can buy, bind and service the controller without reading JSON or a tool name.
- [ ] Purchase and service show a preview and confirmation.
- [ ] Frost-night outcomes appear in the log and inbox.
- [ ] The rule-bound state is visible and an unbound controller does nothing.
- [ ] Power loss stops it and names the next action.
- [ ] Condition decay and the service alert are visible.
- [ ] The 40-head minimum and cap are enforced clearly.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The controller card shows the bound barn and herd, the `frost_heater` rule as bound or unbound in player words, the 4 kW load and the condition with the 10% marker.
- [ ] Buy and Service preview the cash line, the power change and the exact frost-night effect before confirmation, and the receipt settles each once.
- [ ] An unbound, unpowered or worn controller is shown as idle with the reason, and the night log never claims a health gain it did not apply.
- [ ] The climate widget reads temperature, humidity and heat index with units, and a missing reading says "not available" rather than 0.
- [ ] At 360 px the widget and dialogs do not overflow horizontally, and axe is clean with the rule picker open.

## Core dependencies (out of scope)

- The +0.5 health effect, condition decay and power gating are engine rules.
- Barn temperature, humidity and frost come from the weather system.
- Herd health and welfare are livestock engine state.
- Power and generator behavior come from the power system.
