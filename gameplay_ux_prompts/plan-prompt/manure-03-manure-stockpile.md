# Manure stockpile - gameplay UX prompt

> Adapted from `prompts/plan-prompt/manure-03-manure-stockpile.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You start with a pile. It is the cheapest way to store manure, and it shows: no walls, no lid, just a heap that the weather works on while you haul it out to the fields. You learn the rhythm of a small farm - pile it, cover what you can, spread before the winter, and keep the pile from becoming a problem instead of an asset.

## Goals

- Make the stockpile the friendly starter storage: cheapest per kg, smallest overflow fine, and the most weather-exposed.
- Show the trade-off honestly: low cost and low capacity versus exposure and the field-spread rules.
- Teach hauling and land return with setbacks and the winter ban.
- Keep mass honest: what the herd adds, what the pile holds, what the field receives.
- Make compliance light but real - the stockpile still counts toward the MMP and the storage cap.
- Give the player a reason to upgrade to a pit or lagoon later.

## Where it appears

- **Guided Farm:** a Stockpile card in the Manure hub with a fill gauge and a weather exposure note; a spread suggestion; an inbox card before a storm or a full pile.
- **Manual:** More Tools index > Manure (manage storage, haul, compost, spread); Records directory > Barn and Compliance.
- **AI cockpit:** the model's haul and spread calls with the mass balance.

## Core loop

1. **Notice** the pile filling and the weather turning.
2. **Choose** to haul, compost or spread.
3. **Confirm** the field, rate, setbacks and winter status.
4. **See** the pile shrink and the field nutrient card update.
5. **Check** the compliance card for fees and deadlines.
6. **Repeat**, and decide when to upgrade storage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Register stockpile | Manure hub > Storage | Site | Pile record with capacity and condition |
| View status | Stockpile card | - | kg stored, % full, overflow fine |
| Haul manure | Stockpile card > Haul | Field or windrow | Mass moved; cost posted |
| Spread manure | Stockpile card > Spread | Field, rate | Gates checked; soil nutrients credited |
| Build / turn compost | Manure hub > Compost | Mass | Windrow progressed |
| Apply finished compost | Compost card > Apply | Field | Nutrients credited to soil |
| File MMP / pay fee | Compliance card | Form | Deadline cleared or penalty shown |

- **Control specificity:** the spread rate is a bounded number (minimum 1, maximum the field's agronomic cap, step 100, kg/acre, default the cap or the last rate); the haul amount defaults to the full pile or the spreader capacity, whichever is smaller.
- **Picker over id:** field and windrow are picked from the farm's lists with context ("River Bottom - 25 m from the well - blocked"), never typed; the upgrade comparison is a labelled row per storage, not a grid of raw keys.

## Screens and panels

- **Stockpile card:** a fill gauge with capacity, percent full, the smallest overflow fine, condition, and a weather exposure chip ("rain forecast - runoff risk").
- **Upgrade comparison:** the stockpile next to a pit and a lagoon - cost per kg, capacity, overflow fine, footprint and exposure - so upgrading is an informed choice.
- **Spread dialog:** field picker, setback pass-fail, winter status, rate cap and nutrient preview.
- **Compliance card:** animal units, MMP required or exempt, fee due and next deadline.
- **Empty state:** "No storage yet. A stockpile is the cheapest start if you can spread often."

## Feedback and consequences

- **Before:** mass available, hauling cost, field nutrient credit, gate results.
- **After:** "8,000 kg hauled to the River Bottom; 2,400 kg N credited."
- **Warnings:** pile above 80%, storm runoff risk, winter spreading closed, setback breach, MMP overdue.
- **Upgrade nudge:** after a second overflow or a winter with no spreading, the game offers the pit comparison.
- **In-dialog receipt:** after a haul or spread, the dialog keeps a receipt - kg moved, kg N credited, cost and the pile level after - with "Do another" and "Done".
- **Deal visible before commitment:** the spread dialog shows the pile kg available, the rate, the nutrient credit, the cost and each gate's result before the player confirms.

## Progression and unlocks

- The first storage the player can afford, available with the first livestock.
- Tutorial chain: pile -> haul -> spread -> file.
- Later: upgrade to a pit or lagoon, run compost, and automate hauling.

## Failure and recovery

- "The stockpile overflowed - 1,200 kg ran off and an $80 fine posted." -> "Haul now" and "View the runoff note".
- "This field is 25 m from the well; the minimum is 30 m." -> "Choose another field".
- "Winter spreading is closed; the pile must hold until spring." -> "Compost or build a pit".
- "The MMP fee is unpaid; a late penalty applies." -> "Pay now".
- Refusals are specific and leave both the pile and the field unchanged.

## Workers and automation

- Hauling and spreading are work orders with a driver and spreader; the crew panel shows them.
- If the player owns a loader, loading appears as its own short task.
- AI mode: the cockpit shows the model's timing and field choice - useful for comparing with a student's own.

## Accessibility and comfort

- The gauge has a numeric percent and a word.
- Weather exposure is text plus icon.
- Setbacks are a labelled list, not only a map.
- kg and tonnes are labelled, with conversions on hover.
- Reduced motion stops the pile animation.
- Keyboard path: the stockpile card's Haul and Spread buttons are Tab-reachable, the dialog focuses the field picker, Escape closes it with a discard guard, and focus returns to the card.
- The card and dialog hold up at 360 px with no horizontal overflow, 44 px targets on the gauge actions, and an axe-clean exposure chip whose accessible name includes the forecast words, not just the icon.

## Player mental model and learnability

- **Prerequisites:** the student has livestock and can read a fill gauge with a percent value.
- **Likely misconception:** the cheapest storage is the safest. The stockpile card pairs the smallest overflow fine with a weather exposure chip, so cheap and exposed are read together.
- **First success:** register the pile, haul one load to a field, and see the pile shrink and the field nutrients rise.
- **Teaching order:** the pile card, hauling, spreading gates, the MMP, then the upgrade comparison.
- **Safe practice:** a refused spread changes neither the pile nor the field, and the upgrade comparison can be browsed without committing.

## Usability risks

- **Underestimating storm runoff** - prevention: the exposure chip reads "rain forecast - runoff risk" and the inbox warns before a storm; recovery: the runoff note lists the kg lost and the fine.
- **Choosing the stockpile forever without seeing the trade-off** - prevention: the upgrade comparison puts pit and lagoon beside it on cost per kg, capacity, fine and exposure; recovery: the nudge appears after a second overflow or a winter with no spreading.
- **Spreading inside a setback or the winter ban** - prevention: gate results show before confirm; recovery: "Compost or build a pit" when storage must hold.
- **Reading a stale fill number** - prevention: the gauge is the settled stored kg, refreshed by the Night tick; recovery: the history shows what moved.
- **An overflow fine shown without its trigger** - prevention: the fine sits beside the capacity and the current fill, so the player sees how close the pile is; recovery: the runoff note explains what spilled and what posted.
- **Storm runoff read as zero when it is not modelled** - prevention: the exposure chip says what the forecast means and that runoff is weather-driven, not a computed loss; recovery: the runoff note lists actual kg lost after the storm.
- **A disabled Spread with an invisible reason** - prevention: a blocked field keeps its row and states the failing gate beside the disabled confirm; recovery: "Choose another field" keeps the chosen rate.

## Emotional experience and pacing

- **Before:** the small-farm feeling of starting cheap and simple.
- **During:** weather watching and hauling - the pile is an honest, exposed asset.
- **After:** satisfaction at mass moved and fields fed; a spill is a clear cost, not a scolding.
- **Peak and ending:** the first successful spread is the peak; deciding to upgrade storage is the ending.

## Juice and feedback moments

- **Haul confirm** (level 2): the pile gauge drops and the field nutrient card updates; reduced motion: both values update at once; sound: loader scoop, opt-in.
- **Weather exposure warning** (level 1): the chip changes word and icon with the forecast, no alarm color alone; reduced motion: same; sound: none.
- **Overflow** (level 2): the gauge pins at full with the runoff line and fine; reduced motion: static text; sound: none.

## Open questions

- Does the weather exposure chip teach runoff risk before the first storm, or only explain it after?
- Should the upgrade nudge fire on the first winter with a full pile rather than the second overflow?
- Can a student read the per-kg cost comparison between the three storages without a commodity-price context?

## Acceptance criteria

- [ ] A student can register a stockpile, haul, spread and file without reading JSON or a tool name.
- [ ] The pile shows capacity, fill and overflow fine before a spill.
- [ ] The stockpile-versus-pit-versus-lagoon comparison is understandable.
- [ ] Setbacks and the winter gate are shown before spreading.
- [ ] Mass leaving the pile arrives at the field or compost.
- [ ] A refused spread changes nothing.
- [ ] Weather exposure is visible and explained.
- [ ] No raw tool name, field id or storage id appears on the card or the spread dialog; entities are pickers.
- [ ] The spread rate is bounded by the field cap, unit-labelled and defaulted, and the overflow fine is shown with its trigger.
- [ ] The deal - nutrient credit, cost, gate results - is visible before confirming, and a haul ends in an in-dialog receipt.
- [ ] A keyboard-only player can haul and spread, and the 360 px card has no horizontal overflow with an axe-clean exposure chip.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine and inflow are engine constants.
- Setback, winter-spread and nutrient rules are engine; the UI displays them.
- MMP fee and penalty rules are server-side compliance.
- Storm runoff is a weather-driven engine effect; the UI can warn but not compute it.
