# Humidity, leaf wetness and disease - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md`. Focus: the Guided Farm experience of reading canopy wetness, seeing infection pressure build, and timing scouting and treatment in field and greenhouse.

## Player fantasy

The dew stays on the beans until noon, and you are the grower who notices. You want to feel the canopy: humid nights stacking leaf-wetness hours, a disease window opening, a scout walking rows, a spray timed before the pressure becomes loss - and a greenhouse where the same wet air behaves differently under glass.

## Goals

- **Read the wetness signal**: daily relative humidity and rain on the field card, distinct from a neutral default, so a dry spell and a disease-window week look different.
- **See wetness accumulate**: leaf-wetness hours rise after humid nights and rain and fall on dry, windy days, shown as hours - not a constant badge.
- **Understand infection pressure**: wetness hours convert into a pressure band on the stand, with the driver named (hours, temperature, crop stage).
- **Act on pressure**: scout, then treat or hold, with the cost, the window and the expected effect previewed.
- **Cover the greenhouse**: covered crops show their own humidity-driven disease factor, so the player learns that glass changes the physics.
- **Close the loop at sale**: untreated pressure appears in crop quality and yield, reconciled in the harvest summary.
- **Learn the trade-off**: spraying costs money and needs a window; the season recap says whether the treated block beat the held one.

## Where it appears

- **Guided Farm:** the crop desk field card (humidity, rain, leaf-wetness hours, pressure band), the canopy card, the scout report, the treatment dialog, the greenhouse climate card and journal alerts.
- **Manual:** `get_field_status`, `get_climate`, `scout_field` and spray forms, with entity pickers for field or greenhouse - brief.
- **AI cockpit:** the field and greenhouse view with the observation calls, the pressure value and its inputs, the action taken and the resulting disease delta - brief.

## Core loop

1. **Notice** the overnight humidity and rain, and the wetness gauge still high in the morning.
2. **Choose** to scout now, wait for the canopy to dry, or treat blind - with the pressure band and the cost of each visible.
3. **Confirm** the scout or spray: the dialog shows crop stage, spore window, product, cost and the rainfast outlook.
4. **See** the scout report (disease found or not), the pressure change, and the journal line naming field, wetness hours and decision.
5. **Decide again**: treat a hot spot, hold a low-pressure field, or turn to the greenhouse - then follow the stand to harvest.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the canopy signal | Field card > Canopy | - | Humidity, rain, wetness hours and the pressure band with its driver |
| Scout a field | Canopy card > Scout | Field, scout, time | Report with disease found, severity and a confidence note |
| Treat a field | Canopy card > Treat | Field, product, rate, window | Books the spray; pressure effect and cost previewed before commit |
| Hold and watch | Canopy card > Hold | - | Records the decision; the pressure trend stays visible |
| Open the greenhouse | Greenhouse card | House | Humidity, disease factor, venting and heating options |
| Adjust greenhouse air | Greenhouse card > Air | Vent, heat setpoint | Previews the humidity and disease-factor change |
| Harvest | Crop desk > Harvest | Field, machine | Carries quality and yield to the ticket and reconciles the loss |
| Review the season | Season recap | - | Compares treated, held and neglected blocks against pressure days |

- Treatment dialog controls: the field is preselected from the canopy card and shown with its pressure band, the product is a picker with label rate and rainfast interval, acres are derived from the field and read-only, and the rate is a bounded stepper with its unit; the scout is a picker of available scouts with the busy ones grouped and their reason written out.

## Screens and panels

- **Canopy wetness card:** a 14-day strip of humidity and rain above a wetness-hours bar; the current hours large, the pressure band beside it, and one sentence of driver ("11 wet hours at 14 C after a warm humid night").
- **Pressure band:** five steps (low, watch, moderate, high, severe) with colour *and* label, the pressure value, and the date the window opened.
- **Scout report:** rows per field with disease found, severity, plants sampled, and a plain note when a block could not be reached.
- **Treatment dialog:** product, rate, acres, cost, rainfast interval, re-entry note, and the expected pressure reduction as an estimate - never a promised yield.
- **Greenhouse card:** inside humidity, leaf wetness, disease factor, and vent/heat levers with their effect previewed.
- **Harvest summary:** quality grade, yield effect, and a line for disease-attributed loss connecting the wet week to the money.
- **Empty state:** "No disease pressure this week. Humid nights and rain drive leaf wetness - watch the canopy after the next warm wet spell." with the scout action.

## Feedback and consequences

- **Before commitment:** pressure band and driver, scout confidence, spray cost, rainfast window, and the forecast band with its uncertainty.
- **After commitment:** the scout report or spray receipt, the pressure delta, and a journal line naming field, hours and decision.
- **Warnings:** a pressure jump after a humid night, a spray window closing before rain, greenhouse humidity above the disease threshold, rain expected inside the rainfast interval.
- **Never hide:** that pressure is an estimate, the spray cost, a re-used spray interval, or the fact that holding is a decision with a consequence.
- **Trust:** pressure is labelled an estimate computed from weather and stand, not a lab result; when the engine cannot publish a value the card says "not available" with the reason.

- **In-dialog receipt:** a scout or a spray ends on a receipt inside the dialog - the field, the wetness hours at the time, the pressure band before -> after and the cost posted - with "Do another field" and "Done"; it does not close into a toast.

## Progression and unlocks

- **New player:** see humidity and wetness, scout once, read the pressure band - the first humid week teaches the signal.
- **Mid game:** treatment with cost and rainfast trade-offs; the greenhouse card unlocks with the first covered crop.
- **Later:** multi-field comparison and the recap's pressure-day tally, so a student can argue from a season rather than one spray.

## Failure and recovery

- "The canopy is dry enough to spray, but rain is expected inside the rainfast interval. The next label window opens in 2 days." -> wait or pick another field.
- "No scout is free today. The nearest is tomorrow; the pressure band stays visible." -> queue the scout.
- "No disease above threshold: treating now would cost 240 and return little." -> the card states the comparison; the player may still treat.
- "The greenhouse disease factor is high and the vents have been closed for 3 days." -> the air panel opens with the change previewed.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Scouting and spraying are work orders: the crew panel shows the scout or operator, the field, and what the job waits on (dry canopy, free worker, spray window).
- A queued spray stopped by weather shows the stop reason and the next window; it never silently disappears or fires late.
- Automation can pre-scout on a pressure threshold, but treatment stays with the player and its estimate is labelled.

## Accessibility and comfort

- Keyboard path: field card -> canopy card -> scout/treat -> confirm, with focus trapped in the dialog and restored on close.
- Pressure, moisture and disease status are icon + text, never colour alone; the band names its level.
- Wetness hours, humidity percent, temperature and money use tabular figures with units; estimates are visually distinct from settled values.
- Reduced motion: the wetness bar snaps to its value; the pressure band cross-fades without sliding.
- Plain 8th-grade copy for "leaf wetness", "infection pressure" and "rainfast", with first-use tooltips.
- Sound is opt-in; a scout result or a pressure alert is never conveyed by sound alone.

- The canopy card, greenhouse card and treatment dialog fit 360 px with no horizontal overflow, and the band steps and product rows keep 44 px targets.
- Axe serious/critical clean with the treatment dialog open; the pressure band's accessible name is its level word plus value ("moderate, 62"), and the wetness strip is described as hours and humidity in text, not only as bar height.

## Player mental model and learnability

- **Prerequisites:** humidity and rain wet the leaves; wet leaves plus warmth let disease infect; a fungicide protects for a while and rain can wash it off.
- **Likely misconception:** "If it rained, the crop is fine." Rain can open a disease window - the canopy card separates rainfall from wetness hours and shows pressure rising.
- **First success:** scouting a field after a humid night and watching the pressure band move with the report.
- **Teaching order:** humidity -> wetness hours -> pressure band -> scout -> treat -> rainfast -> greenhouse humidity -> harvest reconciliation.
- **Safe practice:** practice mode on a small block; the first scout is free, sprays are previewed and cancelable before the window closes.

## Usability risks

- **Pressure is read as a diagnosis** - prevention: label it an estimate with its inputs and the scout as the confirmation; recovery: the scout report reconciles the band.
- **The spray is treated as a guaranteed save** - prevention: preview shows cost and an expected reduction range, not a promise; recovery: the harvest summary reconciles treated against untreated.
- **A greenhouse humidity spike is missed while the player is in the field** - prevention: a cross-desk alert naming house, factor and enabling action; recovery: the greenhouse card opens from the alert.
- **Trust risk:** a pressure number with no source - prevention: every number names weather inputs and stand stage; unavailable values say so.

- **A scout option disabled with no visible reason** - prevention: a busy or off-shift scout stays in the picker grouped with the reason ("busy until tomorrow") and the default skips them; recovery: the nearest window is offered.
- **A wetness hour value missing and read as "dry"** - prevention: "not reported" renders distinctly from 0 hours, with the last measured day; recovery: the pressure band's driver names what is unknown.

## Emotional experience and pacing

- **Before:** calm vigilance - the forecast is humid and the player knows something may be brewing.
- **During:** focused attention as the wetness bar climbs, the scout walks, and the spray window narrows.
- **After:** either the satisfaction of a treated hot spot or the honest weight of a missed window; both should feel earned.
- **Peak and ending:** the peak is the scout report landing on a high-pressure day; the ending is the harvest line that attributes quality and loss. Remove panic: no flashing red, no auto-spray.

## Juice and feedback moments

- **Wetness bar climbs overnight** (level 2): the bar fills to the new hours with humidity and rain ticks marked; reduced motion: final bar with the number; sound: soft night insects, opt-in.
- **Scout report lands** (level 2): the report unfolds with a severity stamp and the pressure band steps; reduced motion: static stamp; sound: one paper rustle, opt-in.
- **Spray pass completes** (level 3): the treated block gets a brief protective sheen and the pressure band settles; reduced motion: final band and a 150 ms highlight; sound: one engine pass, opt-in.

## Open questions

- Is a five-step band the right resolution, or does the student need the raw pressure number beside it?
- Should greenhouse humidity share the field pressure model or read as a separate "under glass" factor?
- How early must harvest attribution appear for a student to connect a humid week to a grade drop?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows humidity, rain and leaf-wetness hours as engine values, not a constant or a neutral default.
- [ ] Infection pressure is a labelled estimate with its driver, and scouting is the confirmation path.
- [ ] A spray previews cost, rainfast interval and expected pressure reduction before commit.
- [ ] The greenhouse shows its own humidity-driven disease factor and air levers.
- [ ] Disease-attributed quality and yield loss appear in the harvest summary.
- [ ] Any value the engine does not publish shows an honest unavailable state.

- [ ] A scout or spray ends in an in-dialog receipt with the field, wetness hours, the pressure band before -> after and the cost posted.
- [ ] The treatment dialog preselects the field, derives acres read-only, and uses a product picker with label rate and rainfast interval plus a bounded rate stepper.
- [ ] An unavailable scout is a disabled option grouped with its reason, and the default skips it.
- [ ] Missing wetness hours read "not reported", distinct from 0 hours.
- [ ] The treatment dialog at 360 px has no horizontal overflow, is axe serious/critical clean, and the pressure band is announced as its level word plus value.
- [ ] A test names the behaviour: a spray inside the rainfast interval warns and offers the next label window before commit.

## Core dependencies (out of scope)

- Daily humidity, rain and leaf-wetness hours are engine weather and pest model outputs; the UI displays them.
- Infection pressure, the greenhouse disease factor and their effect on quality and yield are engine calibration.
- Spray efficacy and rainfast rules are engine authority; the UI shows the window, not its own chemistry.
- Pest advisory and observation alerts come from the engine alert system; the UI presents them with source and time.
