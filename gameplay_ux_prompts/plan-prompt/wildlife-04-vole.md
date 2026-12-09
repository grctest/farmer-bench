# Vole pressure - gameplay UX prompt

> Adapted from `prompts/plan-prompt/wildlife-04-vole.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Under the snow and in the stubble, the voles are busy all year, and you only see the runs when the damage is done. You want a quiet, year-round watch on your root crops and hay, and to understand why winter controls matter more than a summer trap line.

## Goals

- Make vole pressure a year-round background threat with an early peak, not a one-week event.
- Show that damage can hit root crops and quality as well as yield.
- Keep decisions economic: threshold before purchase.
- Enforce the four-control cap and habituation so the answer is not "buy everything".
- Make observations expire and be clearly dated.

## Where it appears

- **Guided Farm:** `Wildlife` chip with a vole silhouette during damp or cold spells, a Vole detail card, suggestion cards ("Vole runs found near the root cellar field - inspect before winter"), journal and inbox.
- **Manual:** `More Tools` -> `Crops` / `Wildlife`; field and storage detail with species and controls.
- **AI cockpit:** a `Wildlife` job view with the observation, threshold, control and damage effect.

## Core loop

1. **Notice** the vole chip in the cold season or after harvesting a root crop.
2. **Scout** the field and the storage edge to get a fresh count.
3. **Compare** with the threshold and the control costs.
4. **Install** a control if it pays - a raptor perch, a trap line, a mowing pass.
5. **Recheck** in a few weeks; replace habituated controls.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Vole card | Field | Fresh observation (30-day expiry) |
| Install control | Vole card | Field, control | Charges cost, adds control (max 4) |
| View economy | Vole card | Field | Threshold, pressure and cost |
| Remove control | Control list | Control | Ends the effect |
| View damage | Field or storage detail | Field | Estimated crop or storage loss |
| View season | Vole card | Species | All-year band and early peak |

## Screens and panels

- **Vole card:** silhouette, pressure meter, threshold marker, season wheel showing the year-round band and the early peak.
- **Habitat note:** a sentence about where the pressure lives ("Runs cluster along grass margins and near root storage").
- **Observation line:** `Scouted day 12 - 9 runs, pressure 0.55`, age chip, `Scout again`.
- **Threshold card:** break-even in words and ¢.
- **Control list:** type, cost, efficacy, days left, habituation, `Remove`.
- **Damage card:** ¢ and share with the 40% cap.
- **Empty state:** "No voles recorded. Scout margins and storage to start a log."

## Feedback and consequences

- **Before install:** cost, efficacy, duration and break-even verdict.
- **After install:** journal line, control visible, damage estimate updates.
- **Warnings:** pressure rising, stale observation, cap reached, habituated control.
- **Never hide:** that damage is capped, or which crop the loss applies to.

## Progression and unlocks

- **New player:** voles appear around the first root harvest; guided scouting.
- **Mid game:** storage protection and winter control.
- **Later:** habitat management, guardian animals, mastery badges ("Kept the root cellar clean", "Never bought below break-even").

## Failure and recovery

- `Out-of-season sighting.` -> `Record anyway` or `Scout again`.
- `Observation stale.` -> `Scout again`.
- `Four controls already on this field.` -> `Remove one`.
- `Not enough cash.` -> shows the gap.
- `Control habituated.` -> `Replace it`.
- `Already installed.` -> `View it`.
- No refusal spends cash or changes pressure.

## Workers and automation

- Trap lines and mowing are work orders with crew and hours.
- A guardian dog or cat, if kept, is a living control with condition.
- AI mode: the cockpit shows the model's scouting and threshold reasoning.

## Accessibility and comfort

- Keyboard path through the field card and the vole card.
- Bands and species use text and icons.
- The season wheel has a text summary.
- Units on amounts; tabular figures.
- Reduced motion: static wheel.

## Player mental model and learnability

- **Prerequisites:** the student knows root crops and stored feed can be damaged, and that a storage edge can have its own pest pressure.
- **Likely misconception:** voles are a summer field problem. The band runs all year with an early peak, and damage can hit stored roots as well as the field.
- **First success:** scout the margins and the storage edge, read the pressure, and install one control that lowers the damage estimate before winter.
- **Teaching order:** the year-round wheel, the habitat note, scouting field and storage, the threshold, then winter control.
- **Safe practice:** the first voles appear around the first root harvest, and scouting both locations is free.

## Usability risks

- **Scouting only the field and missing storage** - prevention: the habitat note says runs cluster near root storage, and the card offers both locations; recovery: the storage detail shows its own damage estimate.
- **Purchasing below break-even** - prevention: the threshold card and the disabled install state with an override; recovery: remove the control.
- **Using a stale observation in a year-round season** - prevention: the 30-day chip marks it stale; recovery: `Scout again`.
- **Hitting the four-control cap** - prevention: the cap count is on the card; recovery: `Remove one`.

## Emotional experience and pacing

- **Before:** low-grade unease in the cold season.
- **During:** careful inspection of margins and the storage edge.
- **After:** quiet satisfaction at a clean root cellar.
- **Peak and ending:** finding the runs before the damage is the peak; the storage check is the ending. Keep it a slow pressure, not a jump scare.

## Juice and feedback moments

- **Control installed** (level 2): the trap line appears at the margin and the pressure number eases; reduced motion: instant chip; sound: none.
- **Storage damage estimate changes** (level 1): the storage card shows the ¢ and share update; reduced motion: same; sound: none.
- **Early peak marker** (level 1): the season wheel highlights the peak with a text line; reduced motion: static wheel; sound: none.

## Open questions

- Do students understand that a year-round band still has an early peak worth preparing for?
- Is storage damage visible enough to make winter control feel urgent?
- Should the habitat note link to a mowing or margin action?

## Acceptance criteria

- [ ] A student can scout and act on voles without reading JSON or a tool name.
- [ ] The year-round season and early peak are visible.
- [ ] Damage applies to the crop or storage, not just a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale observations are enforced.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, cap and threshold are engine calibration.
- Control values and habituation are engine and catalog data.
- Storage loss modelling is engine settlement.
