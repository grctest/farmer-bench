# Stock water freezing farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/25-stock-water-freezing-farmer.md`. Focus: the Guided Farm experience of a hard freeze - seeing the drinkable share fall, heating or moving water, and resting paddocks whose supply is locked.

## Player fantasy

The trough is a sheet of ice and the herd is bellowing. You want to feel like the one who thought ahead: read the freeze coming, know how much of the water is still drinkable, get a heater running or move the stock, and never lose an animal to a night you could have planned for.

## Goals

- **See the freeze threat**: the forecast low, the trough status, the drinkable share and the water reserve cover on one card, before the first thirsty day.
- **Understand the freeze fraction**: the share of stock water lost to ice is shown as a number with its cause, and it shrinks when you act.
- **Protect the herd**: thirst tiers, and any freeze-driven mortality, are named and attributed, never a vague "an animal died".
- **Heat water deliberately**: installing a heater shows coverage, power cost and which troughs it serves, and actually changes the water state.
- **Rest frozen paddocks**: a paddock whose water is locked is not allocated, and the rotation shows why.
- **Learn the winter**: the season recap shows whether heaters and reserves paid.

## Where it appears

- **Guided Farm:** the Animals desk water card, the Water desk trough list, the rotation map with paddock water share, the Weather strip, Freeze event cards, and the season recap.
- **Manual:** the stock-water, trough and rotation forms with trough and paddock pickers - brief.
- **AI cockpit:** the water view with freeze fraction, heater coverage and the alerts raised, calls made and rejected with reason - brief.

## Core loop

1. **Notice** the freeze forecast and the trough card's drinkable share.
2. **Choose** to install a heater, service one, move stock, rest a paddock or draw on reserves.
3. **Confirm** after a preview of cost, coverage and expected drinkable share.
4. **See** the settled result next morning: trough status, thirst tier and herd condition.
5. **Plan** the next freeze from the journal and the heater coverage map.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the water day | Water card | - | Freeze forecast, trough status, drinkable share and reserve cover |
| Install a heater | Trough list > Heat | Trough, heater type | Coverage and power cost previewed; water state changes when installed |
| Service a heater | Trough list > Service | Trough | Fault cleared; downtime and cost shown |
| Move stock | Rotation map > Move | Herd, paddock | Herd moved to a paddock with an open water source |
| Rest a paddock | Rotation map > Rest | Paddock | Allocation blocked while its water share is low; reason recorded |
| Draw on reserves | Water card > Reserves | Source, volume | Reserve falls, cover days update |
| Answer a thirst alert | Freeze card > Alert | Herd, choice | Heat, move or accept; the choice is journaled |

- The heater dialog takes a trough picker whose rows read paddock, herd and current drinkable share, a heater-type select, and a power draw shown in kWh per night with its running cost; a trough id stays in the technical detail, never in the label.
- Reserve draw is a volume in L bounded by the reserve on hand and defaulting to the cover gap, with the cover-days equivalent shown beside the field; move and rest use paddock and herd pickers, and a paddock below the safe share appears disabled with its reason written out.

## Screens and panels

- **Water card:** forecast low in °C, hours below freezing, drinkable share with a frozen-share bar, and reserve cover in days.
- **Trough list:** each trough with its paddock, heater status, drinkable share and the herd it serves; frozen troughs are sorted first.
- **Rotation map:** paddocks shaded by water share with a legend in words, and the next planned move.
- **Thirst tier strip:** the herd's tier with what it means in plain words and the next tier down.
- **Freeze event card:** the night's low, the frozen share, what was heated, and what it cost.
- **Reserve quality panel:** source, quality band, days of cover, and any curtailment.
- **Empty state:** "No freeze pressure yet. Frozen troughs will appear here on the first hard frost."

## Feedback and consequences

- **Before commitment**: heater coverage and power cost, the expected drinkable share after the action, reserve draw, and the herd that will be affected.
- **After commitment**: journal lines naming the night, the trough, the herd and the settled thirst or mortality outcome; cash and power deltas.
- **Warnings**: a freeze in the next two days, a trough below half drinkable, a herd on a paddock whose water is locked, and reserves below two days.
- **Never hide**: the frozen share, the heater cost, or the fact that a herd went thirsty and why no action was in place.
- **Receipt:** a heater install ends on a receipt with the trough, the coverage added, the kWh per night and the drinkable share before → after; a rest or move receipt names the paddock's water share and the herd it protects, and stays until dismissed.
- **The deal before commitment:** the install confirmation repeats coverage, the nightly power cost and the expected drinkable share as one block before the button; the reserve draw shows reserve before → after and the cover days it buys.

## Progression and unlocks

- **New player:** one trough, one herd, the water card and a mild frost.
- **Mid game:** multiple troughs, heater coverage, and rotation off frozen paddocks.
- **Later:** a multi-day freeze with reserve decisions, heater failures, and a recap comparing winters.

## Failure and recovery

- "This trough has no power connection. Run power first." -> the refusal links to the power action.
- "This paddock's water is below the safe share. The herd cannot be moved here." -> the map shows paddocks that are open.
- "The heater is installed but not drawing: check the fault." -> the service action is one click away.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Heater installation and water runs are work orders with a crew and a phase; the trough list shows who is assigned and what waits.
- Overnight water checks can be queued as a duty; the crew panel shows which nights are covered and which are not, so a gap is a visible risk.

## Accessibility and comfort

- Keyboard path: water card -> trough list -> heater dialog -> confirm; focus returns to the trough row.
- Frozen share is shown as a number and a word ("60% frozen"), never only ice-blue color.
- °C, L, kWh and days with tabular figures; estimates are labeled.
- Reduced motion: the frozen-share bar snaps to its value; ice crackle and wind are decorative and can be off.
- Plain words: "drinkable share", "reserve cover" and "thirst tier" are explained once on first use.
- At 360 px the water card, trough list and heater dialog stack in one column with no horizontal overflow; Heat, Service and Rest keep 44 px targets.
- Axe clean on the Animals desk with the heater dialog open; each trough row's accessible name matches its visible text (paddock, status, drinkable share) rather than a trough id.

## Player mental model and learnability

- **Prerequisites:** animals need liquid water, water freezes, and a heater or an open source solves it.
- **Likely misconception:** that stock water is unlimited because there is a trough - students will forget that ice reduces the drinkable share and that paddock water can lock a rotation. The frozen-share bar and the paddock shading exist to break that assumption.
- **First success:** installing a heater on the herd's trough before a frost and seeing the drinkable share stay high in the morning.
- **Teaching order:** freeze forecast -> frozen share -> thirst tiers -> heater -> rotation, by doing through one mild freeze.
- **Safe practice:** Practice mode with a starter herd; heater actions are previewed and a move can be reversed the same day.

## Usability risks

- **A frozen paddock is allocated anyway** - prevention: the rotation refuses a paddock below the safe water share and says why; recovery: the map lists open paddocks and the herd can be moved.
- **The freeze warning arrives after the loss** - prevention: alerts are raised on the forecast and only count as met while an action exists; recovery: the card keeps the enabling action and the journal records the timeline.
- **Heater coverage is overestimated** - prevention: coverage is per trough and shown on the trough row; recovery: the service action and the coverage map reveal gaps.
- **The drinkable share is trusted as exact** - prevention: label it as the engine's figure for the current trough state, with its update time; recovery: the trough detail shows the inputs it is based on.
- **A trough action is disabled with no visible reason** - prevention: a greyed Heat or Service states its cause on the row ("no power connection", "already heated"); recovery: the row links to the power or service action.
- **A reserve draw entered in litres is read as days** - prevention: the amount field is in L and shows the cover-days equivalent beside it; recovery: the draw preview restates both before it commits.

## Emotional experience and pacing

- **Before:** preparedness - a cold night is coming and there is time.
- **During:** urgency with a clear next step as the ice forms.
- **After:** relief when the herd drinks, and an honest sting when a heater failed.
- **Peak and ending:** the peak is the first hard freeze survived with water open; the ending is the winter recap. Remove helplessness: a loss always names the missing action.

## Juice and feedback moments

- **Frozen-share bar rises** (level 1): the bar steps up with the share in words and the trough row re-sorts; reduced motion: value changes in place; sound: none.
- **Heater comes on** (level 2): the trough badge turns from "frozen" to "open" and the share settles; reduced motion: badge and final share; sound: a soft hum, opt-in.
- **Herd drinks after a freeze** (level 3): the thirst tier eases and the herd tile settles, once; reduced motion: static tier; sound: a gentle water sound, opt-in.

## Open questions

- Should the player see a thaw time estimate, and how uncertain is it?
- Is heater power cost best shown per night, per month, or both?
- When a trough is partly frozen, is a percent share clearer than liters available?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The water card shows the freeze forecast, the drinkable share and the reserve cover before the first thirsty day.
- [ ] A heater action shows coverage and cost and visibly changes the trough's water state.
- [ ] A paddock below the safe water share cannot be allocated without a stated reason.
- [ ] Thirst tiers and any freeze-driven death are named and attributed in the journal.
- [ ] Freeze warnings are raised on the forecast while an enabling action still exists.
- [ ] Trough, paddock and herd are pickers; no trough id is a label and no volume is entered without a unit and a maximum.
- [ ] The heater dialog shows coverage, kWh per night and the drinkable share before → after before it installs, and the receipt repeats them.
- [ ] A disabled trough action states its reason and links to the enabling action.
- [ ] The water card and trough list at 360 px have no horizontal overflow, and Heat, Service and Rest are 44 px targets.
- [ ] Axe reports no serious or critical violations with the heater dialog open.

## Core dependencies (out of scope)

- The freeze fraction, drinkable share, reserve quality, thirst tiers, heater effects and freeze mortality are engine calibration; the UI displays them.
- The nightly herd pass owns water consumption, thirst and deaths; the UI previews and reports.
- Weather generation decides the freezing nights; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
