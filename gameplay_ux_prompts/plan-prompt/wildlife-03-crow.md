# Crow pressure - gameplay UX prompt

> Adapted from `prompts/plan-prompt/wildlife-03-crow.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You just planted, and the crows know it. You want to catch the first black shapes on the field, decide whether a scare is worth it, and see the stand survive because you acted in the right week - not because a number moved quietly in a log.

## Goals

- Make crow pressure visible in its real window: fresh seed and seedlings are the vulnerable stage.
- Show the season honestly, including any disagreement between the active window and the peak day, rather than hiding one.
- Put damage on the stand: a reduced plant count or lower lot quality, not a scouting note.
- Keep control economic: threshold first, purchase second, habituation later.
- Bound and expire observations so the player acts on fresh information.

## Where it appears

- **Guided Farm:** `Wildlife` chip with a crow silhouette after planting, a Crow detail card, suggestion cards ("Crows are working the new corn - protect the stand"), journal and inbox.
- **Manual:** `More Tools` -> `Crops` / `Wildlife`; field detail species list and controls.
- **AI cockpit:** a `Wildlife` job view with the observation, threshold, control and stand outcome.

## Core loop

1. **Notice** the crows after planting: the field chip appears and the stand status shows early loss.
2. **Scout** to get a fresh count and the vulnerable stage note.
3. **Check** the threshold card and the control list.
4. **Install** a scare if it pays; the field shows the device and the stand stops thinning as fast.
5. **Replace** the control when it becomes habituated, or accept the loss.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Crow card | Field | Fresh observation (30-day expiry) |
| Install control | Crow card | Field, control | Charges cost, adds a control (max 4) |
| View economy | Crow card | Field | Threshold, pressure and control cost |
| Remove control | Control list | Control | Ends the effect |
| View damage | Field detail | Field | Estimated stand or quality loss |
| View season | Crow card | Species | Active window and peak marker |

- **Install dialog controls:** the field is preselected from the card you opened and `control` is a picker - each type with its cost, efficacy and days left - never a typed id; pressure is a bounded 0-1 value shown with a band word next to the ¢ threshold.
- **Defaults and bounds:** the picker preselects the cheapest control that clears break-even (or the cheapest with `Below break-even` on its face when none does); the 4-control cap reads `2 of 4` in the dialog, not only after a refusal.

## Screens and panels

- **Crow card:** silhouette, pressure meter, threshold marker, season wheel with both the active band and the peak marker; a note is shown when they do not overlap ("The profile's peak day falls outside its active window - this is shown as-is").
- **Vulnerable stage banner:** `Seedlings - crows can pull the stand`, with the days of risk left.
- **Observation line:** `Scouted day 61 - pressure 0.44`, age chip, `Scout again`.
- **Threshold card:** break-even in words and ¢.
- **Control list:** type, cost, efficacy, days left, habituation, `Remove`.
- **Damage card:** ¢ and share of crop value with the 40% cap.
- **Empty state:** "No crows recorded. Scout after planting to start a log."

## Feedback and consequences

- **Before install:** cost, efficacy, duration and break-even verdict.
- **After install:** journal line, control visible on the field, stand loss slows from the next day.
- **Season mismatch:** if the peak and active window disagree, the wheel shows both and the summary explains it plainly.
- **Warnings:** seedlings at risk, pressure rising, stale observation, cap reached, control habituated.
- **Never hide:** the stand loss or the cap.
- **Deal visible before commitment:** the install confirm block reads control, cost, cash before → after, efficacy, duration and the break-even verdict in one place, labelled `estimate` until the charge posts.
- **In-dialog receipt:** after `Install`, the dialog stays on the outcome - control added, ¢ charged, cash after, days left - with `Do another` and `Done`; the journal line is a second copy, not the only record.

## Progression and unlocks

- **New player:** crows arrive after the first corn planting; guided scouting.
- **Mid game:** control rotation against habituation.
- **Later:** multiple fields, guardian animals, and mastery badges ("Saved a stand from crows", "Never bought below break-even").

## Failure and recovery

- `Out-of-season sighting.` -> `Record anyway` or `Scout again`.
- `Observation is stale - 33 days old.` -> `Scout again`.
- `Four controls already on this field.` -> `Remove one`.
- `Not enough cash.` -> shows the gap.
- `Control habituated - birds ignore it.` -> `Replace it`.
- `Already installed.` -> `View it`.
- Refusals cost nothing and stay in the journal.

## Workers and automation

- Installing a scare device is a small work order; the crew panel shows it.
- A guardian dog appears as a living control with condition and morale.
- AI mode: the cockpit shows whether the model scouted before buying and how it handled the season data.

## Accessibility and comfort

- Keyboard path from field card -> crow card -> action -> confirm.
- Season and pressure use text plus icons.
- The wheel has a text summary and the mismatch note is included there.
- Units on amounts; tabular figures.
- Reduced motion: static wheel.
- At 360 px the wheel, threshold card and control list stack in one column with no horizontal overflow; `Scout again` and each `Remove` keep 44 px targets.
- Axe serious/critical clean on the card and the install dialog; the wheel's accessible name is its visible text summary, and the mismatch note is never hover-only.

## Player mental model and learnability

- **Prerequisites:** the student knows freshly planted seed is vulnerable and can read the stand count.
- **Likely misconception:** crows eat the harvest. They pull seedlings and seed, so the loss is a stand reduction, and a scare only matters while the stand is thin.
- **First success:** after planting, scout the crow pressure and install a scare that keeps the stand count from thinning.
- **Teaching order:** the post-planting chip, the vulnerable stage banner, scouting, the threshold, then habituation and replacement.
- **Safe practice:** the first crows arrive on a small corn field and the stand loss is capped, so the lesson costs less than a full crop.

## Usability risks

- **Scaring after the vulnerable stage has passed** - prevention: the vulnerable stage banner shows the days of risk left; recovery: the control can be removed to stop its upkeep.
- **Ignoring a peak/window mismatch** - prevention: the card shows both markers with the note that the peak falls outside the active window; recovery: the text summary repeats it.
- **Using a stale observation** - prevention: the 30-day age chip disables install; recovery: `Scout again`.
- **Misreading stand loss as a price loss** - prevention: the damage card shows stand share and ¢; recovery: the harvest journal ties the stand to the final yield.
- **A pressure meter reading 0 when nothing was scouted** - prevention: the meter says `Not scouted` with the last scouting day, never zero; recovery: `Scout again` in the same line.
- **`Install` disabled with the reason only in a tooltip** - prevention: cap reached, cash short and stale scouting each print their reason and next action beside the button; recovery: `Remove one`, `Scout again` or the cash gap in ¢.

## Emotional experience and pacing

- **Before:** hope right after planting.
- **During:** irritation at the first black shapes and a quick decision.
- **After:** satisfaction when the stand holds; honesty when the scare came too late.
- **Peak and ending:** the stand count holding through the vulnerable window is the peak; the harvest is the ending. Remove the feeling of a silent loss in a log.

## Juice and feedback moments

- **Scare installed** (level 2): the device appears on the field and the stand count stops falling; reduced motion: instant chip; sound: none.
- **Crows arrive after planting** (level 1): the crow chip appears with the vulnerable stage banner; reduced motion: same; sound: caw, opt-in.
- **Stand loss reported** (level 1): the stand number drops with a plain reason line; reduced motion: same; sound: none.

## Open questions

- Is the stand count a number students can interpret, or does it need a plants-per-acre label?
- Does the mismatch note build trust or look like a bug to a student?
- Should a scare have a visible field presence, or is a chip enough?

## Acceptance criteria

- [ ] A student can scout and protect a stand without reading JSON or a tool name.
- [ ] The vulnerable crop stage and the crow season are visible.
- [ ] A peak/active-window mismatch is shown, not hidden.
- [ ] Damage is a stand or lot effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale observations are enforced with reasons.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.
- [ ] The pressure meter reads `Not scouted` (never 0) before the first observation, and every ¢ figure carries its unit and the 40% cap.
- [ ] The install dialog shows cost, cash before → after, efficacy, duration and break-even before confirm, and ends in a receipt with `Do another`.
- [ ] `Install` is never disabled without its reason and next action on the face (cap, cash gap, stale scouting).
- [ ] The card and install dialog are axe serious/critical clean, keyboard-complete with Escape and focus return, and have no horizontal overflow at 360 px.
- [ ] A test names the behaviour: a stale observation blocks install, a peak/window mismatch is shown, and a refusal changes no cash and no control count.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, cap and threshold are engine calibration.
- Control values, habituation and duration are engine and catalog data.
- The active-days window and peak day are profile values; the UI displays both.
- Stand-loss and lot-quality settlement are engine rules.
