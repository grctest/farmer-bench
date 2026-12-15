# Manure pit - gameplay UX prompt

> Adapted from `prompts/plan-prompt/manure-01-manure-pit.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The pit under the barn is your workhorse: it takes everything the herd makes, day after day, and it never complains - until it overflows. You watch the fill line, haul on time, turn some of it into compost, and spread the rest on the right field on the right day. Clean barns, fed fields, no fines.

## Goals

- Make daily accumulation visible: kg in, percent full, days until full, and the overflow fine at stake.
- Let the player haul, compost and spread, moving real mass from barn to field with nothing minted.
- Teach the compost ritual: three turns, sixty days of cure, roughly half the mass finished.
- Gate spreading with real setbacks - 30 m from water and wells, 90 m from houses - plus the winter ban.
- Make compliance a calendar the player can win: MMP over 500 animal units, filing fee, annual fee, dated penalties and a next action.
- Keep the pit recoverable: a missed haul is a cost and a warning, not a dead end.

## Where it appears

- **Guided Farm:** a Manure hub card on the barn; a storage card with a fill gauge; a "Spread" suggestion when a field can take it; an inbox card when the pit nears full.
- **Manual:** More Tools index > Manure (manage storage, haul, compost, spread, file MMP); Records directory > Barn and Compliance; field picker for spreading.
- **AI cockpit:** the model's haul, compost and spread calls with the resulting mass, nutrients and cash.

## Core loop

1. **Notice** the fill gauge climbing and the "days to full" countdown.
2. **Choose** haul to a field, build or turn compost, or spread directly.
3. **Confirm** the destination, the cost and the nutrient preview.
4. **See** mass move, the field's nutrient card change and the pit level drop.
5. **Check** the compliance card for the next deadline.
6. **Repeat** - and empty the pit again before it overflows.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Register pit | Manure hub > Storage | Site | Pit record with capacity and condition |
| View status | Pit card | - | kg stored, % full, days to full, fine at stake |
| Haul manure | Pit card > Haul | Field or windrow | Mass moved; cost posted |
| Build compost pile | Manure hub > Compost | Mass | Windrow started |
| Turn compost | Compost card | - | Turn count toward three |
| Apply finished compost | Compost card > Apply | Field | Finished mass to soil; nutrients credited |
| Spread manure | Pit card > Spread | Field, rate | Setback and winter gates checked; soil changed |
| File MMP | Compliance card | Form | Filing accepted or a specific rejection |
| Pay annual fee | Compliance card | - | Fee posted; deadline cleared |

- **Control specificity:** the spread rate is a bounded number (minimum 1, maximum the agronomic cap for that field, step 100, unit kg/acre, default the cap or the last rate used), and the spreader load is bounded by the pit's stored kg and the spreader's capacity.
- **Picker over id:** field, windrow and pit are chosen from the farm's own lists with a label and context ("Hill Quarter - 40 ac - 120 m from the creek - pass"); no field id, pit id or windrow id is typed.
- **Defaults are decisions:** the field picker preselects the nearest field that passes every gate, never a field that is blocked by setback or winter.

## Screens and panels

- **Pit card:** a fill gauge with capacity, kg stored, percent full, days to full, overflow fine if it spills, and condition.
- **Manure hub tabs:** Storage / Compost / Land return / Compliance.
- **Spread dialog:** a field picker with distance-to-water, well and house indicators (pass or fail), winter status, nutrient preview and cost - all before the confirm button.
- **Compost card:** turns done (0/3), cure days (0/60), estimated finished mass, and the next step in plain words.
- **Compliance card:** animal units, MMP required or exempt, filing status, annual fee due, next deadline with days remaining.
- **Field nutrient card:** the change from an application, with each nutrient on its own line.

## Feedback and consequences

- **Before spreading:** every gate's result, the nutrient credit and the cost; a failing gate disables the confirm with the reason.
- **After:** "12,000 kg hauled from the pit to Hill Quarter; 3,600 kg N credited. Cost $340."
- **Warnings:** pit at 80%, overflow occurred, winter spreading closed, setback breach, MMP overdue, dead-stock deadline, collection due.
- **Mass balance:** the pit card and the field card always reconcile - what leaves the pit arrives at the field or the compost pile.
- **In-dialog receipt:** after a haul or spread, the dialog keeps a receipt - kg moved, kg N credited, cost, the field and the pit level after - with "Do another" and "Done", instead of only an after-action toast.
- **Deal visible before commitment:** the spread dialog shows the nutrient credit, the cost and the pit level after the load before the player confirms, and marks any projected figure as an estimate.

## Progression and unlocks

- Unlocks with the first livestock.
- Tutorial chain: empty the pit once -> build compost -> apply finished compost -> file the first MMP.
- Later: a second storage kind, winter spreading strategy, and the full nutrient plan.

## Failure and recovery

- "The pit is full - 2,400 kg overflowed and a $120 fine posted." -> "Haul now".
- "This field is 18 m from a well; the minimum is 30 m." -> "Choose another field".
- "Winter spreading is closed until spring." -> "Store or compost instead".
- "The MMP filing is 5 days late; a 10% late fee applies." -> "File now".
- "The spreader is at capacity." -> "Make two trips".
- A refused spread leaves the pit and the field unchanged and keeps the dialog open.

## Workers and automation

- Hauling and spreading are work orders: a driver and spreader are bound and shown in the crew panel.
- Compost turning is a chore the crew can handle; the player sets the schedule.
- AI mode: the cockpit shows the model's haul timing, compost choices and spread fields against the pit level.

## Accessibility and comfort

- Gauges always pair color with a number and a word ("82% - nearly full").
- Setback rings on the map have text labels and a list view.
- Units are kg and tonnes, always labelled; a hover shows the conversion.
- Tables and forms are keyboard-operable; the spread dialog traps focus.
- Reduced motion stops the fill-level pulse.
- Keyboard path: the hub tabs are arrow-navigable, the spread dialog focuses the field picker first, Escape closes it with a discard guard, and focus returns to the pit card's Spread button.
- The spread dialog fits 360 px as a single column (gates, rate, preview, confirm stacked) with no horizontal overflow, and every picker and stepper keeps a 44 px target; the gauge and gate labels are axe-clean with names that match their visible text.

## Player mental model and learnability

- **Prerequisites:** the student has livestock, can read a fill gauge, and knows manure is a resource as well as a waste.
- **Likely misconception:** a full pit is only a storage problem. The pit card pairs the fill level with the overflow fine, so a student sees the money at stake.
- **First success:** haul one load from the pit to a field and watch the pit drop and the field nutrient card rise.
- **Teaching order:** the fill gauge, hauling, compost, spreading gates, then the MMP.
- **Safe practice:** a refused spread leaves the pit and the field unchanged and keeps the dialog open.

## Usability risks

- **Spreading too close to a well or water** - prevention: the spread dialog lists each setback with pass or fail before confirm; recovery: "Choose another field" keeps the rate and product.
- **Ignoring the winter ban** - prevention: the winter gate sits beside the setback list and disables confirm; recovery: the dialog offers "Store or compost instead".
- **Trusting the pit gauge without the days-to-full estimate** - prevention: the card shows kg stored, percent full and days to full together; recovery: the inbox warning at 80% links to hauling.
- **Losing track of mass between pit and field** - prevention: the after-action line states kg hauled and kg N credited; recovery: the pit card and field card reconcile.
- **A disabled Spread with an invisible reason** - prevention: when a gate fails the confirm button names the failing gate beside it ("Blocked: 18 m from a well, minimum 30 m"), not a silent grey button; recovery: "Choose another field" keeps the rate and product.
- **Days-to-full read as exact** - prevention: the card labels days to full as an estimate beside the settled percent full; recovery: the overflow warning states the fine that posted, not a forecast.
- **A missing nutrient value read as zero** - prevention: a nutrient with no published effect says "not credited" instead of 0; recovery: the field card lists what was credited line by line.

## Emotional experience and pacing

- **Before:** mild housekeeping pressure as the gauge climbs.
- **During:** a practical rhythm - haul, turn, spread, file.
- **After:** relief at a low gauge and a nutrient-rich field; no shame on a spill, just a cost and a next step.
- **Peak and ending:** applying finished compost is the peak; filing the MMP and seeing the deadline clear is the ending.

## Juice and feedback moments

- **Haul confirm** (level 2): the pit gauge drops while the field nutrient card fills; reduced motion: both values update at once; sound: spreader rumble, opt-in.
- **Compost turn** (level 1): the turn count moves to 1/3 and the cure counter resets its cue; reduced motion: static counters; sound: none.
- **Overflow** (level 2): the gauge overshoots in amber with the fine line, not a siren; reduced motion: static fine text; sound: none.

## Open questions

- Is the 30 m setback readable on the map without a list view, or does the list carry the learning?
- How many turns of compost should be taught in the tutorial before the player is left to the schedule?
- Does a student understand animal units before the MMP card explains it, or does the gauge need its own primer?

## Acceptance criteria

- [ ] A student can register a pit, haul, compost, spread and file an MMP without reading JSON or a tool name.
- [ ] Fill level, days to full and overflow fine are visible before a spill.
- [ ] Every spread shows all setback gates and the winter gate before confirmation.
- [ ] Hauling reconciles: mass leaving the pit arrives at the field or compost.
- [ ] A missed deadline produces a specific penalty and a next action.
- [ ] Alerts cover overflow, due dates, fines and the next enabling tool.
- [ ] A rejected action never mints cash or nutrients.
- [ ] No raw tool name, field id or pit id appears on the hub card or the spread dialog; entities are pickers with human labels.
- [ ] The spread rate is bounded by the agronomic cap, unit-labelled in kg/acre and defaulted; a blocked field is never the default.
- [ ] The deal - nutrient credit, cost and pit level after - is visible before confirming, and estimates are labelled.
- [ ] A spread ends in an in-dialog receipt with kg moved, kg N credited and cost, and a keyboard-only player can complete it.

## Core dependencies (out of scope)

- Capacity, overflow fine, per-kg pricing, daily manure yield and compost shares are engine constants.
- Setback distances, winter-spread dates and nutrient effects are engine rules; the UI displays them.
- MMP thresholds, fees, penalty percentage and the Night posting are server-side compliance.
- A field-scout read of pit fill and days-to-full is not currently exposed; the UI uses the barn card until it is.
