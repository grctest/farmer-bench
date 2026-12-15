# Field-microclimate farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/21-field-microclimate-farmer.md`. Focus: the Guided Farm experience of two fields under one forecast getting different weather - frost pockets, elevation, hail and drydown.

## Player fantasy

You know your fields are not the same place. The bottom field frosts while the hill field is fine; hail strips one side of the farm and leaves the other; the sandy field dries down three days faster after rain. You want the field card to explain that difference - the frost pocket offset, the elevation, the hail multiplier, the drydown rate - so that when the regional forecast says "cold night", you already know which field to worry about and which one to harvest first.

## Goals

- **Show the profile:** each field's microclimate traits - frost pocket offset, relative elevation, hail risk multiplier, drydown rate - in plain terms.
- **Resolve the forecast:** one regional forecast becomes per-field weather, and the player can see where it diverged.
- **Explain frost:** a cold night changes a field's minimum by its pocket offset and elevation, with the stand risk attached.
- **Explain hail:** the same swath damages fields differently by their multiplier, and the card attributes the difference.
- **Explain drydown:** grain moisture after rain falls at each field's rate, and the harvest window differs.
- **Sequence the harvest:** the player can order fields by moisture and frost risk and see yield and moisture settle accordingly.

## Where it appears

- **Guided Farm:** the Field desk with a Microclimate tab - a profile card, a Morning compare strip, a Hail swath card, a Drydown chart; the Harvest planner showing per-field moisture and frost gate; and the season recap's field comparison.
- **Manual:** field-status and climate forms with field pickers, plus the harvest work order showing the frost gate.
- **AI cockpit:** the field weather and harvest calls the model made, the per-field values returned, and any rejected call with its code.

## Core loop

1. **Notice** the profile card and the morning compare: which field is colder, wetter or more hail-prone.
2. **Choose** a field to harvest, or a night to protect, or a field to plant first.
3. **Confirm** the harvest order with the moisture, the frost gate and the expected grade in view.
4. **See** the per-field result: frost damage on one field, clean grain on another, moisture settling at different rates.
5. **Plan** the next pass from the recap's field-by-field comparison.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a field profile | Microclimate tab | Field | Frost offset, elevation, hail multiplier, drydown rate |
| Compare this morning | Morning strip | Two fields | Per-field temperature and the reason for the difference |
| Inspect a hail swath | Hail card | Swath | Fields hit, per-field damage, and the multiplier used |
| Read drydown | Drydown chart | Field, days | Moisture trajectory toward equilibrium after rain |
| Sequence harvest | Harvest planner | Field order | Per-field moisture, frost gate, expected grade |
| Review field comparison | Season recap | - | Yield and moisture by field under the same regional weather |

- Harvest planner controls: fields are a sortable list (by moisture, frost risk or expected grade) reachable by keyboard, and the order is changed with move up/down buttons that announce the new position; the confirm dialog shows the field order as numbered rows, each with moisture, gate state and expected grade, and the machine is a picker of available machines.

## Screens and panels

- **Profile card:** four rows in plain words - "Frost pocket: 1.8 C colder on still nights", "Elevation: +12 m", "Hail risk: 1.4x the regional swath", "Drydown: 1.1%/day faster than the county" - each with an icon and an estimate tag where it is a model value.
- **Morning compare strip:** two or three field thermometers for the same dawn, with the regional forecast as a reference line and the offset that explains each gap.
- **Hail swath card:** the swath outline, the fields it crossed, and a per-field damage table with the multiplier shown.
- **Drydown chart:** moisture on the y-axis, days on the x-axis, one line per field, the equilibrium line dashed, and the harvest-safe band shaded.
- **Harvest planner:** a sortable field list by moisture, frost risk or expected grade, with the frost gate shown as a lock and its reason.
- **Empty state:** "No field has a distinct microclimate yet. Profiles appear once fields are placed." with a link to the map.

## Feedback and consequences

- **Before commitment:** the harvest preview shows moisture, the frost gate, the expected grade and dockage; a frost-blocked field is locked with the reason and the next safe estimate.
- **After commitment:** a journal line such as "Harvested Riverbend: 18.2% moisture. Home still 22.4% and frost-pocketed - gate closed." and the planner updating.
- **Warnings:** a frost night forecast with a field's pocket below the crop's threshold, a hail swath crossing a field with a high multiplier, and a field drying past the safe band - each with the field and the number.
- **Never hide:** the multiplier used, the offset behind a temperature, or the fact that drydown is a projection.

- **In-dialog receipt:** the harvest order ends on a receipt inside the dialog - the field, the moisture at harvest, the grade, the dockage and the gate state - with "Harvest another field" and "Done"; the planner row updates from the receipt, not from a toast.

## Progression and unlocks

- **New player:** one field, the profile card and a simple harvest; the compare strip opens with the second field.
- **Mid game:** the hail card and the drydown chart unlock after the first storm that hits one field and not another.
- **Later:** the differential harvest planner and the recap comparison appear once the farm spans two microclimates.

## Failure and recovery

- "Frost gate closed: Riverbend is 2 C below the harvest threshold." -> the planner shows the next safe window.
- "Microclimate profile is implicit for this field." -> the card says the profile is not explicitly set and shows the engine default rather than inventing one.
- "Drydown estimate is unavailable." -> the chart keeps the measured moisture and says the trajectory cannot be projected.
- "The hail multiplier is not published for this field." -> the damage table shows the damage and marks the multiplier unavailable.

## Workers and automation

- Harvest orders carry the field's frost gate; the queue shows a blocked order with the field and the reason.
- The crew panel can stage machines at the driest field first; the planner shows the proposed sequence before it is committed.

## Accessibility and comfort

- Keyboard path: Field desk -> Microclimate tab -> profile row -> compare -> harvest planner -> confirm.
- Temperature differences use sign and words ("colder"), not colour alone; the frost gate uses a lock icon plus text.
- Temperatures use C, moisture uses percent, hail uses a multiplier with "x"; all with tabular figures.
- Reduced motion: the drydown lines appear in full; the hail swath does not shake.
- Plain copy: "frost pocket" is explained as "low ground where cold air settles", and "drydown" as "how fast grain loses moisture after rain".

- The Microclimate tab, compare strip and harvest planner reflow to one column at 360 px with no horizontal overflow, and the planner's sort and reorder controls are 44 px targets.
- Axe serious/critical clean on the Field desk with the planner open; the drydown chart has a text table equivalent, and each profile row's accessible name is its visible sentence ("Frost pocket: 1.8 C colder on still nights").

## Player mental model and learnability

- **Prerequisites:** the student knows fields differ in position and soil, and that frost and hail hit unevenly.
- **Likely misconception:** that the regional forecast is the field forecast. The morning compare strip shows the same forecast with two different thermometers and names the offset.
- **First success:** predicting which field frosts first and seeing the compare strip confirm it.
- **Teaching order:** profile -> morning difference -> frost -> hail -> drydown -> harvest sequencing -> recap.
- **Safe practice:** Practice mode; a harvest can be previewed across fields, and a frost-blocked order is never forced.

## Usability risks

- **The regional number is taken as the field number** - prevention: every per-field figure shows the offset that produced it; recovery: the morning compare lists the regional reference.
- **Hail damage seems random** - prevention: the swath card shows the multiplier and the path; recovery: the field history keeps each swath.
- **Harvest order is chosen by habit** - prevention: the planner sorts by moisture and frost risk and shows the grade difference; recovery: the recap compares the order taken with the best possible.
- **Trust risk:** profiles are model values - prevention: each is tagged estimate with its source; unavailable multipliers are stated.

- **A frost-gated field's lock shown with no reason** - prevention: the lock carries the field's temperature, the threshold and the next safe estimate; recovery: the planner suggests the field that is safe now.
- **A missing drydown rate read as "will not dry"** - prevention: "cannot be projected" renders distinctly from a slow rate, with the measured moisture kept; recovery: the chart keeps the last measured points.

## Emotional experience and pacing

- **Before:** familiarity - these fields have personalities.
- **During:** alertness on a frost night or before a hail forecast.
- **After:** either the satisfaction of a field-specific call, or an honest lesson from a wrong one.
- **Peak and ending:** the peak is the dawn compare after a cold night; the ending is the recap's field table. Remove the feeling that weather is unfair: each difference has a named cause.

## Juice and feedback moments

- **Dawn compare resolves** (level 2): the thermometers settle at different heights and the offset labels appear; reduced motion: final heights; sound: a quiet morning birdsong, opt-in.
- **Hail swath crosses** (level 2): the swath path draws across the fields and each hit field's damage stamp lands; reduced motion: stamps only; sound: a muffled hail burst, opt-in.
- **Drydown crosses the safe band** (level 3): the field line enters the harvest band and the planner row unlocks; reduced motion: final line and row; sound: a soft grain rustle, opt-in.

## Open questions

- Is a multiplier ("1.4x") the clearest hail language, or is a risk word plus the last damage better?
- Should the morning compare be a strip of thermometers or a small table?
- How much of the drydown physics should be visible before it stops being farm intuition?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's frost offset, elevation, hail multiplier and drydown rate are visible in plain words.
- [ ] A regional forecast visibly resolves into different per-field values with the cause named.
- [ ] The same hail swath damages fields differently and the card attributes it.
- [ ] The drydown chart shows per-field moisture trajectories toward equilibrium.
- [ ] The harvest planner sequences fields by moisture and frost risk, and the frost gate blocks with a reason.
- [ ] Any profile value the engine does not publish shows an honest unavailable state.

- [ ] The harvest order ends in an in-dialog receipt with the field, moisture, grade, dockage and gate state, and the planner row updates from it.
- [ ] The planner is keyboard-sortable and reorderable with announced positions, and the confirm dialog lists the numbered field order with moisture, gate and grade plus a machine picker.
- [ ] A frost-gated field's lock carries its temperature, threshold and next safe estimate.
- [ ] A missing drydown rate reads "cannot be projected", distinct from a slow rate, with measured moisture kept.
- [ ] The Field desk at 360 px has no horizontal overflow, the planner is axe serious/critical clean, and the drydown chart has a text table equivalent.
- [ ] A test names the behaviour: reordering by frost risk changes the numbered confirm order.

## Core dependencies (out of scope)

- Per-field weather resolution, frost offsets, elevation, hail damage and drydown are engine systems; the UI displays their output.
- Field locations and identity come from the engine.
- Harvest moisture, grade and yield settlement remain engine authority.
