# Rabbit pressure - gameplay UX prompt

> Adapted from `prompts/plan-prompt/wildlife-05-rabbit.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The rabbits find the tender rows before you do. You want to see the browse damage early in the spring window, decide whether fencing this field is worth it, and keep the pressure from quietly rebuilding along the hedgerow.

## Goals

- Make rabbit pressure a short spring window the player can prepare for.
- Show damage on the crop or lot quality, capped and estimated.
- Keep control economic: threshold first, then cost, then habituation.
- Bound controls to four per field and expire observations after 30 days.
- Teach that habitat edges drive pressure, so mowing and fencing decisions matter.

## Where it appears

- **Guided Farm:** `Wildlife` chip with a rabbit silhouette, Rabbit detail card, suggestion cards ("Rabbit browse on the new rows - protect the field edge"), journal and inbox.
- **Manual:** `More Tools` -> `Crops` / `Wildlife`; field detail with species and controls.
- **AI cockpit:** a `Wildlife` job view with observation, threshold, control and damage.

## Core loop

1. **Notice** browse damage on young plants and the rabbit chip.
2. **Scout** the field edge for a fresh count.
3. **Check** the threshold card.
4. **Install** fencing or another control if it pays.
5. **Recheck** after two weeks and replace a habituated control.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Rabbit card | Field | Fresh observation (30-day expiry) |
| Install control | Rabbit card | Field, control | Charges cost, adds control (max 4) |
| View economy | Rabbit card | Field | Threshold, pressure and cost |
| Remove control | Control list | Control | Ends the effect |
| View damage | Field detail | Field | Estimated crop loss |
| View season | Rabbit card | Species | Active window and spring peak |

- **Scout and install controls:** `Field` is a picker of fields with their edge and last scouting date, not a typed id; `control` is a picker listing fencing, traps and habitat work with cost, efficacy and days left.
- **Defaults and bounds:** scouting defaults to the field in view and expires after 30 days; pressure is a bounded 0-1 value with a band word; the picker preselects the cheapest control that clears break-even and the cap reads `2 of 4` inline.

## Screens and panels

- **Rabbit card:** silhouette, pressure meter, threshold marker, season wheel with the spring active band and peak.
- **Browse note:** "Damage clusters at field edges and hedgerows."
- **Observation line:** `Scouted day 58 - 6 sightings, pressure 0.48`, age chip, `Scout again`.
- **Threshold card:** break-even in words and ¢.
- **Control list:** type, cost, efficacy, days left, habituation, `Remove`.
- **Damage card:** ¢ and share with the 40% cap.
- **Empty state:** "No rabbits recorded. Scout the hedgerow to start a log."

## Feedback and consequences

- **Before install:** cost, efficacy, duration and break-even verdict.
- **After install:** journal line, control visible, damage estimate updates.
- **Warnings:** spring window open, pressure rising, stale observation, cap reached, habituated.
- **Never hide:** the cap, the edge effect or the crop affected.
- **Deal visible before commitment:** the install block shows control, cost, cash before → after, efficacy, duration and the break-even verdict together, and says plainly when the spring window is already open (`Late for this window`).
- **In-dialog receipt:** after `Install`, the dialog keeps the outcome - fence line added, ¢ charged, cash after, browse estimate change - with `Do another` and `Done`; the journal line is not the only confirmation.

## Progression and unlocks

- **New player:** rabbits appear after the first vegetable or seedling planting; guided scouting.
- **Mid game:** edge management and control rotation.
- **Later:** guardian animals, habitat changes, mastery badges ("Fenced before the first browse", "Never bought below break-even").

## Failure and recovery

- `Out-of-season sighting.` -> `Record anyway` or `Scout again`.
- `Observation stale.` -> `Scout again`.
- `Four controls already on this field.` -> `Remove one`.
- `Not enough cash.` -> shows the gap.
- `Control habituated.` -> `Replace it`.
- `Already installed.` -> `View it`.
- Nothing is spent on a refusal.

## Workers and automation

- Fence and trap work are crew work orders with hours.
- A guardian dog is a living control with condition and morale.
- AI mode: the cockpit shows whether the model scouted and respected the threshold.

## Accessibility and comfort

- Keyboard path from field card -> rabbit card -> action -> confirm.
- Bands and species use text and icons.
- The season wheel has a text summary.
- Units on amounts; tabular figures.
- Reduced motion: static wheel.
- At 360 px the wheel, browse note and control list stack in one column with no horizontal overflow; `Scout again` and `Remove` keep 44 px targets.
- Axe serious/critical clean on the card and install dialog; the wheel's accessible name is its visible text summary including the spring band and peak.

## Player mental model and learnability

- **Prerequisites:** the student can scout the field edge and read a pressure band.
- **Likely misconception:** rabbits damage the whole field evenly. Browse clusters at edges and hedgerows, so fencing the edge can protect most of the value.
- **First success:** scout the hedgerow, see the spring pressure, and fence the edge before the first browse.
- **Teaching order:** the spring window on the wheel, edge scouting, the threshold, fencing, then rechecking for habituation.
- **Safe practice:** the first rabbits appear after the first seedling planting, and the damage cap keeps the first lesson affordable.

## Usability risks

- **Fencing after the window opens** - prevention: the spring band and the days-left note are on the wheel; recovery: the control still reduces damage but the summary says it is late.
- **Browsing in the wrong area** - prevention: the browse note and the edge highlight on the field; recovery: the observation names where the sightings were.
- **Using a stale count** - prevention: the 30-day age chip; recovery: `Scout again`.
- **Purchasing below the threshold** - prevention: the button states `Below break-even`; recovery: explicit override or removal.
- **Edge damage shown as a whole-field average** - prevention: the damage card names the edge share and the field marks where the sightings were; recovery: the observation lists the locations.
- **A disabled `Install` with the reason only on hover** - prevention: cap, cash gap and stale count each print their reason and next action beside the button; recovery: `Remove one`, `Scout again` or the ¢ gap.

## Emotional experience and pacing

- **Before:** noticing chewed rows early.
- **During:** a quick, low-cost decision about the edge.
- **After:** satisfaction when the rows recover; mild annoyance when the rabbits move along the hedge.
- **Peak and ending:** the first browse-free week is the peak; the season summary is the ending. Remove the feeling that the hedgerow is a lost cause.

## Juice and feedback moments

- **Fence installed** (level 2): the fence line draws along the edge and the browse estimate drops; reduced motion: instant line; sound: none.
- **Browse found** (level 1): the field edge highlights with the browse note; reduced motion: same; sound: none.
- **Habituation step** (level 1): the control label changes and the efficacy number falls; reduced motion: same; sound: none.

## Open questions

- Does the edge model teach habitat thinking, or does it just look like a random damage multiplier?
- Is rabbit fencing visually distinct enough from the deer fence to avoid confusion?
- Should mowing the hedgerow be offered as a habitat control here?

## Acceptance criteria

- [ ] A student can scout and control rabbits without reading JSON or a tool name.
- [ ] The spring season and peak are visible.
- [ ] Damage is a crop or lot effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale observations are enforced.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.
- [ ] The spring window and days left are visible before fencing, and a fence set after it opens is labelled late rather than hidden.
- [ ] Browse damage is an estimate that names the crop, the edge share and the 40% cap, never a settled loss.
- [ ] `Install` is never disabled without a written reason (cap, cash gap, stale count) and a next action.
- [ ] Card and install dialog pass axe, keyboard (Escape, focus return) and 360 px overflow checks.
- [ ] A test names the behaviour: the observation names where the sightings were, habituation lowers efficacy visibly, and a refusal changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, cap and threshold are engine calibration.
- Control values, habituation and duration are engine and catalog data.
- Crop and lot damage settlement are engine rules.
