# Hive-water-stress forage-dearth farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md`. Focus: the Guided Farm experience of colony water reserve, drought dearth and hauling water.

## Player fantasy

It's the hottest, driest week of the year and the field has gone quiet. You fill the water trough, watch the colony stop fanning so hard, and feel the difference between bees that have water and bees that don't. This is care at the smallest, most literal scale: litres, days, and a nectar flow that comes back when the drought breaks.

## Goals

- **See the reserve:** litres in the colony's water reserve, the daily draw and days of cover, per hive.
- **Show the draw:** the reserve should fall each day with the draw, not stay a display number.
- **Make stress legible:** a dry colony in dearth should show its health and nectar penalties with the factor explained.
- **Make refill honest:** the water action should restore the reserve once, cost real money, and be repeatable under a unique id.
- **Compare:** the season summary should show a hot dry stretch with and without watering.
- **Respect dearth:** the dearth state comes from the bloom calendar, and the card should say so.

## Where it appears

- **Guided Farm:** the Apiary desk Water card, the hive water gauge, the dearth badge and the haul water dialog.
- **Guided Farm:** Journal alerts at 3 days of cover and when stress begins.
- **Manual:** `get_apiary_quality`, `colonyWaterObservation`, and the `manage_bees` water-haul form with a hive picker.
- **AI cockpit:** the apiary job view with reserve, draw and stress inputs, the haul call and its cost delta.

## Core loop

1. **Notice** the water gauge falling and the dearth badge.
2. **Choose** to haul water now or wait for rain.
3. **Confirm** with litres, cents per litre, the total cost and days of cover after.
4. **See** the result: reserve restored, stress easing, health and nectar factor updating.
5. **Plan** the repeat through the dearth and compare with the unwatered outcome.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read water | Apiary desk > Water | Hive | Reserve, draw, days of cover, stress state |
| Haul water | Water card > Haul | Hive, litres | Reserve restored; cost previewed and charged |
| Inspect colony | Hive card | Hive | Health, nectar factor, stores |
| Read dearth | Dearth badge | - | Bloom calendar state and severity |
| Harvest | Hive card > Harvest | Hive, frames | Honey under stress |
| Review the season | Season recap | - | Watered vs unwatered outcome |

- **Control specificity:** the Haul dialog is a hive picker (hive name, colony health, reserve, stress chip) plus a litres number input with a stepper and quick chips (25 / 50 / 100 L); the manual water form reuses the same hive picker.
- **Bounds, units, defaults:** litres are bounded below by 1 and above by the reserve's free capacity (the input clamps at full with the reason at the field), default to the amount that restores the reserve to full or the dearth's remaining draw, whichever is smaller; litres, cents per litre and total cents each carry unit chips.
- **Picker over id:** hives are listed by name and colony state - never by hive id - and the haul order's unique id appears only in the receipt as a small reference, not as the player's handle.

## Screens and panels

- **Water card:** a tank gauge in litres with the daily draw, days of cover as an estimate, and a stress chip ("stressed", "ok", or "unavailable").
- **Haul dialog:** a litres control, the engine's cents per litre, the total cost, and days of cover after the haul.
- **Dearth badge:** dearth severity and the bloom-calendar reason ("no nectar sources in bloom").
- **Colony card:** health, nectar factor, water reserve and the last water event.
- **Season chart:** honey and colony health against hot days and hauls.
- **Counterfactual summary:** the same weather with and without water, labelled as a model estimate.
- **Empty state:** "No water events yet. Hot weather will start the draw."

## Feedback and consequences

- **Before commitment:** litres needed, cost, days of cover after, and the stress penalty explained.
- **After commitment:** the reserve, the cost deducted, the stress change, and journal lines.
- **Warnings:** 3 days of cover, dearth plus heat, a haul that would overflow the reserve, a hive with zero water.
- **Never hide:** that days of cover is an estimate, that the stress state is unavailable if not published, or that the dearth is bloom-calendar-based.
- **In-dialog receipt:** the haul closes on a receipt in the dialog - hive, litres hauled, cents per litre, total, reserve before -> after, days of cover after as an estimate - with "Haul to another hive" before Done.
- **The deal is visible before commitment:** the dialog shows litres, cost and days of cover after together above Confirm, so a haul is priced against the dearth it buys through before it is committed.

## Progression and unlocks

- **New player:** one hive, the reserve gauge, and the first hot week.
- **Mid game:** hauling with cost, and dearth stress.
- **Later:** multiple hives and the season comparison of watered vs not.

## Failure and recovery

- "The colony is out of water and the dearth continues: health and nectar gain are reduced." -> Haul now.
- "The reserve is full: hauling would waste money." -> The haul action is disabled with the reason.
- "Water stress state is not published." -> Honest unavailable; show the reserve and draw only.
- "No bloom sources in the calendar: dearth expected for N more days." -> Plan the hauls.

## Workers and automation

- Water hauling is a work order with a crew and a cost per litre; the queue shows the next haul.
- The crew panel shows who is on apiary duty and what the haul waits on.
- A "haul when reserve is low" order can be queued, with the threshold shown as an overrideable chip.

## Accessibility and comfort

- The tank gauge has a numeric litres label and a text state, not just a fill level.
- Litres, cents per litre and totals carry units; money with currency.
- Stress is icon + word + factor value.
- Dearth is explained in words, not only a badge color.
- Reduced motion: the gauge snaps to values; no shimmer.
- Keyboard path from the water card to the haul dialog.
- Keyboard: Water card -> Haul -> hive picker -> litres stepper -> Review -> Confirm, with Escape closing the dialog and focus returning to the Water card; the tank gauge is announced as "reserve 340 litres, draw 60 a day, about 5 days of cover, estimate".
- 360 px: the gauge, the stress chip and the dearth badge stack without horizontal overflow, and the litres chips and Confirm are 44 px targets.
- Stress is icon + word + factor, the dearth badge carries its words, and accessible names match the visible chip text; axe is clean with the haul dialog open.

## Player mental model and learnability

- **Prerequisites:** bees drink water, especially in heat, a colony can run dry, and drought means less nectar.
- **Likely misconception:** "Bees get all the water they need from nectar." In a dearth there is little nectar and cooling demand rises - the water card's draw and the dearth badge together explain why.
- **First success:** haul water during a hot dearth and see the stress chip clear.
- **Teaching order:** reserve -> draw -> days of cover -> stress -> refill cost -> dearth.
- **Safe practice:** Practice mode; the first haul is cheap and the counterfactual shows the difference.

## Usability risks

- **Trust risk: days of cover looks exact** - prevention: label it an estimate from the current draw; recovery: the gauge updates as the draw changes.
- **Wasting money on a full reserve** - prevention: the haul is disabled at full with the reason; recovery: no charge.
- **Refill repeated accidentally** - prevention: one haul per confirm with a unique order id; recovery: the receipt lists each haul.
- **Stress blamed on disease when it is water** - prevention: the colony card names water stress; recovery: the season chart separates causes.
- **Haul is disabled at full with no reason** - prevention: the disabled Haul says "reserve is full - hauling would waste money" and the litres input shows the free capacity; recovery: the stress chip and gauge make the full state obvious without the dialog.
- **Days of cover is read as a promise** - prevention: it is labelled an estimate from the current draw, and the draw's own uncertainty is named when the stress state is unavailable; recovery: the gauge updates as the draw changes and the journal records the actual dry-out.
- **A zero reserve is read as an unpublished value** - prevention: zero and "not published" use different words and different chips ("empty" versus "unavailable"); recovery: the colony card shows the last water event.

## Emotional experience and pacing

- **Before:** care and a little worry in the heat.
- **During:** a simple, physical act - hauling water - with a clear cost.
- **After:** relief when the colony recovers; a fair accounting when the drought wins.
- **Peak and ending:** the peak is the first day after a haul when the stress clears; the ending is the season comparison. Remove: the feeling that water is decorative.

## Juice and feedback moments

- **Reserve refills** (level 2): the tank fills to the new level and the stress chip eases; reduced motion: final level; sound: water pour, opt-in.
- **Stress clears** (level 2): the colony card's chip flips to ok and the nectar factor ticks up; reduced motion: final value; sound: a calm bee hum, opt-in.
- **Dearth breaks** (level 3): the first bloom reopens and the flow number rises; reduced motion: final values; sound: soft rain, opt-in.

## Open questions

- Should water be a shared apiary resource or per hive?
- How visible should the stress factor be before a student has felt a loss?
- Is the counterfactual comparison worth showing mid-season, or only at the end?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The water card shows reserve, draw and days of cover per hive.
- [ ] The reserve falls with the draw each day.
- [ ] A dry colony in dearth shows health and nectar penalties.
- [ ] The haul action restores the reserve once, charges its cost, and can be repeated.
- [ ] Water stress is shown where published and honestly unavailable where not.
- [ ] The season summary compares watered and unwatered outcomes.
- [ ] No raw tool name, JSON or hive id appears on the Water card or haul dialog; the hive is a picker showing colony state.
- [ ] Litres are bounded by the free capacity, unit-labelled and defaulted; the total cost updates as the value changes.
- [ ] The haul dialog shows litres, cost and days of cover after before Confirm, and the receipt repeats them afterwards.
- [ ] Days of cover is labelled an estimate; "empty" and "unavailable" are distinct states, not both rendered as zero.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the haul dialog open.
- [ ] A test names the behaviour: one haul restores the reserve once, charges its cost, and a second accidental confirm cannot re-charge under a new id.

## Core dependencies (out of scope)

- Water consumption, the stress factors, the haul cost and the dearth severity are engine-owned.
- Publishing the water-stressed state and making refill idempotent are engine work; the UI shows an unavailable state until then.
- Honey grade and settlement remain engine authority.
