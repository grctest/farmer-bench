# Deer pressure - gameplay UX prompt

> Adapted from `prompts/plan-prompt/wildlife-01-deer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You walk the field edge at dusk and see the browse line: deer have been here. You want to know how bad it is, whether spending on a fence or a scare device is worth it, and to watch the damage estimate fall when you act - while the herd quietly comes back next year.

## Goals

- Make deer a seasonal pressure the player can read: a profile card, an observation, a pressure number against a break-even threshold.
- Show the damage reaching the crop: a yield or lot-quality effect, never just a scouting note.
- Teach that control is an economic decision: below the threshold, controls cost more than they save.
- Keep controls bounded, honest and temporary: a cap per field, habituation, duration.
- Make observations expire: stale data is labelled, not trusted.

## Where it appears

- **Guided Farm:** `Wildlife` chip on field cards with a silhouette and pressure band, a Deer detail card in a `Wildlife` group, suggestion cards ("Deer pressure is above break-even in Field 3 - consider a fence"), journal and inbox.
- **Manual:** `More Tools` -> `Crops` / `Wildlife` for scouting and controls; field detail with the species list and active controls.
- **AI cockpit:** a `Wildlife` job view showing the observation, threshold, control decision and damage effect.

## Core loop

1. **Notice** the wildlife chip: deer present, pressure band, days into the season.
2. **Scout** the field to get a fresh observation.
3. **Compare** pressure with the break-even threshold card.
4. **Install** a control if it pays, or close the panel and accept the damage.
5. **Watch** the pressure and damage estimate change over the following days, and see habituation wear the control down.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Wildlife card | Field | Fresh observation (expires after 30 days) |
| Install control | Wildlife card | Field, control type | Charges cost, adds a control (max 4 per field) |
| View economy | Wildlife card | Field | Threshold vs pressure vs control cost |
| Remove control | Control list | Control | Stops its upkeep and effect |
| View damage | Field detail | Field | Estimated crop damage from this species |
| View season | Wildlife card | Species | Season band and peak on a wheel |

## Screens and panels

- **Deer card:** silhouette, `Present` band, pressure meter with a number, threshold marker, season wheel with the peak day marked, and the active-window band.
- **Observation line:** `Scouted day 142 - 3 sightings, pressure 0.62` with an age chip (`fresh`, `aging`, `stale`) and `Scout again`.
- **Threshold card:** "Controls pay while pressure is above X. Below it, the damage avoided is less than the control cost."
- **Control list:** type, cost, efficacy, days left, habituation level (`fresh`, `familiar`, `ignored`), and `Remove`.
- **Damage card:** estimated loss in ¢ and as a share of crop value, with the cap explained: "Wildlife damage is capped at 40% of this field's crop value."
- **Season wheel:** a year ring with the active band and the peak marker; if the profile's peak and active window disagree, both are shown with a note.
- **Empty state:** "No deer recorded on this field. Scout to start a season log."

## Feedback and consequences

- **Before install:** cost, expected efficacy, days of effect, and whether pressure is above the threshold.
- **After install:** journal line ("Installed fence on Field 3: 12,000¢, deer pressure reduced"), the control appears in the list and the damage estimate updates next day.
- **Below threshold:** the install button says `Below break-even - controls cost more than they save` and needs an explicit override checkbox.
- **Warnings:** pressure rising, observation stale, four controls already installed, control habituated, out-of-season sighting.
- **Never hide:** the damage estimate, the cap, or the difference between a control that works and one the deer ignore.

## Progression and unlocks

- **New player:** first deer damage appears after the first corn stand; the threshold card unlocks with the first scouting.
- **Mid game:** multiple species, control rotation against habituation.
- **Later:** guardian animals and habitat management, and mastery badges ("Stopped deer damage below the cap", "Never bought a control below break-even").

## Failure and recovery

- `No deer in season today - the sighting is out of season.` -> `Record it anyway` or `Scout again`.
- `This observation is 41 days old and can no longer be used.` -> `Scout again`.
- `This field already has 4 controls.` -> `Remove one` or `Strengthen another`.
- `Not enough cash.` -> shows the gap and the cheapest control.
- `This control is habituated - its effect is nearly zero.` -> `Replace it`.
- `The same control is already installed.` -> `View it`.
- Each refusal is specific, non-destructive and journaled.

## Workers and automation

- Installing a control is a work order with crew and hours; the crew panel shows it.
- A guardian dog, when kept, appears as a living control with condition and morale, not a magic number.
- AI mode: the cockpit shows whether the model scouted first and whether it respected the threshold.

## Accessibility and comfort

- Keyboard path from field card -> wildlife card -> scout/install -> confirm.
- Species and pressure bands use text and icons, not colour alone.
- The season wheel has a textual season summary.
- Units: ¢, acres, days; tabular figures.
- Reduced motion: the wheel is static.

## Acceptance criteria

- [ ] A student can scout, read the threshold and install a control without reading JSON or a tool name.
- [ ] The deer pressure and its season are visible.
- [ ] Damage is shown as a crop effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation before purchase.
- [ ] Below-threshold purchases are discouraged and require an explicit override.
- [ ] The four-control cap is enforced with a clear reason.
- [ ] Stale observations are labelled and cannot be silently used.
- [ ] The result appears in the journal/inbox and a rejected action changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, the damage cap and the economic threshold are engine calibration.
- Control catalog entries, efficacy, cost, duration and habituation are engine and catalog values.
- Observation noise and expiry are engine rules; the UI shows age and confidence.
- Crop loss reaching yield or lot quality is engine settlement.
