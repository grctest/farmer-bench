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

## Acceptance criteria

- [ ] A student can scout and control rabbits without reading JSON or a tool name.
- [ ] The spring season and peak are visible.
- [ ] Damage is a crop or lot effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale observations are enforced.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, cap and threshold are engine calibration.
- Control values, habituation and duration are engine and catalog data.
- Crop and lot damage settlement are engine rules.
