# Bloom-calendar farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/33-bloom-calendar-farmer.md`. Focus: the Guided Farm experience of nectar windows, bloom-driven hive placement and the mowing blackout.

## Player fantasy

You learn the farm's flowering rhythm like a song - wildflower meadow first, then the crop fields - and move your hives to be where the nectar is. The fantasy is choreography: hives arriving just as a field opens, and the small horror of watching a mower erase a window you were counting on.

## Goals

- **See the bloom calendar:** which sources are flowering, their start and end windows, and the nectar expected each day.
- **Place hives deliberately:** beside anthesis crops and wildflower patches, with the bloom bonus previewed before the move.
- **Respect the window:** nectar season start/end and the cut-nectar window after mowing are visible dates, not hidden constants.
- **Make mowing a real decision:** mowing a blooming field should warn about the blackout, its duration and the hives that depend on it.
- **Connect flow to harvest:** bloom-driven daily gain should show up in extractable honey, grade and settlement.
- **Learn the calendar:** the season recap shows which windows paid and which were missed or mowed away.

## Where it appears

- **Guided Farm:** the Apiary desk Bloom calendar card, the field card bloom stage chip, the mowing confirm dialog and the hive placement map.
- **Guided Farm:** a Journal alert when a window opens or closes, and a suggestion card when a hive sits beside a blooming field.
- **Manual:** `get_apiary_quality`, `get_field_status`, `manage_bees`, and the field-work mowing form with the bloom stage shown.
- **AI cockpit:** the apiary job view with the bloom inputs, the honey-flow delta and any rejected call with its code.

## Core loop

1. **Notice** the bloom calendar: today's open sources, the next window, and any hive outside a window.
2. **Choose** to place or move a hive toward bloom, hold, or mow a field for other reasons.
3. **Confirm** with the window dates, the bloom bonus estimate and - for mowing - the blackout length.
4. **See** the day flow: nectar kg, the active bloom source per hive, and the journal line.
5. **Plan** the next move: harvest before a window closes, or queue the mow after it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the calendar | Apiary desk > Bloom | - | Open windows, stages, and hives covered |
| Place a hive | Apiary desk > Place | Hive, field or meadow | Bloom bonus preview and siting result |
| Move a hive | Hive card > Move | Hive, destination | Travel stress and new bloom coverage previewed |
| Mow a field | Field card > Mow | Field, machine | Bloom stage warning and blackout duration before confirm |
| Harvest | Hive card > Harvest | Hive, frames | Extractable honey from bloom-driven flow |
| Open a field | Field card | Field | Bloom stage, days in stage, nectar contribution |
| Review the season | Season recap | - | Windows used, missed, and blacked out |

- Hive placement takes hive and destination pickers (a field or meadow by name and bloom stage); the mow dialog takes field and machine pickers and shows the blackout days before confirm.
- No hive, field or source id is typed; the placement map's bonus readout is the only number the drag changes.

## Screens and panels

- **Bloom calendar strip:** a year band with wildflower and crop windows, a today marker and per-source labels; window edges read "estimate" when derived from month-granular data.
- **Bloom source list:** each source with its crop or meadow name, stage, days remaining, nectar per day and hives in range.
- **Hive placement map:** bloom radius rings, hive pins, and a bonus readout that updates as you drag.
- **Mowing dialog:** field, bloom stage, "mowing now blacks out nectar until day X", and the affected hives listed.
- **Honey flow chart:** daily kg with bloom windows shaded behind it.
- **Harvest preview:** flow-driven honey, grade and capacity.
- **Empty state:** "No bloom sources yet. Plant a nectar crop or find a wildflower meadow."

## Feedback and consequences

- **Before commitment:** window dates with uncertainty, the bloom bonus estimate, mowing blackout duration and affected hives, and the harvest estimate.
- **After commitment:** daily nectar posted, the source that supplied it, the blackout applied, and journal lines.
- **Warnings:** a hive outside every window, mowing a field in bloom, a window closing within 3 days, overlapping windows that will split foragers.
- **Never hide:** that the calendar uses month-granular dates (show an estimate label), or that a mowed window is gone until the next bloom.
- **Receipt:** a placement receipt shows the source, the window and the bonus applied; a mow receipt shows the window lost, the blackout until day X and the hives affected, and stays until dismissed.
- **The deal before commitment:** the mow dialog repeats the blackout length and affected hives before the confirm button, and the placement preview shows the window end date beside the bonus.

## Progression and unlocks

- **New player:** one wildflower window and one hive; the calendar shows only today and the next window.
- **Mid game:** crop bloom windows, the placement bonus, and the mowing blackout.
- **Later:** overlapping windows, multi-hive allocation, and season planning against the full calendar.

## Failure and recovery

- "This field is in bloom. Mowing now removes nectar until day 214." -> Keep mowing (with the consequence restated) or Cancel.
- "No nectar flowing today: all sources are past bloom." -> Show the next window and the hives it will cover.
- "This hive is 900 m from the nearest bloom." -> Offer Move or accept the low flow.
- "The bloom calendar is month-granular; the exact last day is an estimate." -> Show the estimate band.

## Workers and automation

- Mowing and hive moves are work orders; the queue warns when a mow would overlap a bloom window.
- A hive-move order shows travel stress and the day the hive starts foraging at the new site.
- The crew panel shows who is assigned to the mow and what the bloom warning is holding.

## Accessibility and comfort

- Calendar windows are not color-only: each has a label, a pattern and a stage name.
- Stage names are plain words ("flowering", "past bloom") beside the crop's name.
- Dates are day numbers, with month names where a calendar exists.
- Nectar figures are in kg with tabular numerals; estimates are marked.
- Reduced motion: the calendar does not slide; the today marker snaps.
- Keyboard: calendar cells are reachable and announce their window.
- At 360 px the calendar strip and source list stack with no horizontal overflow; Mow, Place and Move are 44 px targets.
- Axe clean on the Apiary desk with the mowing dialog open; window edges labelled "estimate" carry the word, not only a dashed style.

## Player mental model and learnability

- **Prerequisites:** flowers give nectar only while blooming; bees forage within a radius of the hive.
- **Likely misconception:** "More flowers always means more honey, and mowing is just tidying." Mowing a blooming field removes nectar for the rest of the window - the mowing dialog states the blackout in days and hives.
- **First success:** move a hive beside a blooming field and see the daily nectar rise.
- **Teaching order:** bloom stage -> window dates -> placement bonus -> mowing blackout -> harvest timing.
- **Safe practice:** Practice mode; mowing is previewed, and a first mow during bloom is recoverable by waiting for the next window with the loss shown.

## Usability risks

- **Mowing a blooming field by accident** - prevention: the mow dialog shows the bloom stage and blackout length, defaulting to Cancel; recovery: the journal names the lost window and the next one.
- **Trust risk: the calendar looks precise while it is month-granular** - prevention: label window edges as estimates and show the flat-month note in the detail; recovery: the season recap compares estimate and actual.
- **The placement bonus is assumed permanent** - prevention: the map shows the window end date; recovery: a move suggestion when it closes.
- **Overlapping windows split foragers invisibly** - prevention: the source list shows hives in range of each window.
- **A hive outside every window has no action beside it** - prevention: the stalled-flow state shows the next window and offers Move; recovery: the source list marks which hives each window will cover.
- **A hive placed in range but outside bloom gets no feedback** - prevention: the placement preview says "outside every open window" before the move; recovery: the map shows the nearest window.

## Emotional experience and pacing

- **Before:** curiosity about the farm's rhythm.
- **During:** focus while matching hives to windows.
- **After:** delight when flow spikes; a clean regret when a mow costs a window.
- **Peak and ending:** the peak is the first hive placed just before peak bloom; the ending is the season calendar with your windows marked used. Remove: confusion about why flow stopped.

## Juice and feedback moments

- **Bloom window opens** (level 2): the calendar band fills and the source list row wakes; reduced motion: static fill; sound: a soft chime, opt-in.
- **Hive placed beside bloom** (level 2): the placement ring settles and the bonus number counts up; reduced motion: final bonus; sound: one bee pass, opt-in.
- **Peak flow day** (level 3): the honey flow bar rises above the rest and the hive card glows once; reduced motion: bar only; sound: a warm hum swell, opt-in.

## Open questions

- How much of the year calendar should a new player see before the first winter?
- Should mowing during bloom be a soft warning or a hard block with an override?
- How do we show overlapping windows without turning the calendar into a color soup?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bloom calendar shows each source's window start/end and today.
- [ ] Placing a hive beside an anthesis crop previews and then applies a bloom bonus.
- [ ] Mowing a blooming field warns with the blackout duration and affected hives before confirm.
- [ ] Daily honey flow responds to active bloom, and harvest reflects it.
- [ ] Window dates derived from month-granular data are labelled estimates.
- [ ] Hive, destination, field and machine are pickers; no source, field or hive id is a label.
- [ ] The mowing dialog shows the bloom stage, blackout days and affected hives before confirm, defaults to Cancel, and the receipt repeats them.
- [ ] At 360 px the calendar and source list have no horizontal overflow, and window cells are keyboard reachable.
- [ ] Axe reports no serious or critical violations with the mowing dialog open.

## Core dependencies (out of scope)

- The bloom calendar data, qualifying bloom crops and nectar season fields are engine-owned.
- Bloom active state, the placement bonus and the daily honey-gain path belong to the apiary simulation.
- Stamping a nectar blackout when a blooming crop is mowed is engine work; the UI can only warn until it ships.
- Honey grade and settlement remain engine authority.
