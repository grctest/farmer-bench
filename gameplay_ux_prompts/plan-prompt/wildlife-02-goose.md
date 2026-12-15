# Goose pressure - gameplay UX prompt

> Adapted from `prompts/plan-prompt/wildlife-02-goose.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Spring brings the flocks, and they land on your young crop like a feathered hail storm. You want to see them coming on the season wheel, weigh a noisy deterrent against the damage, and feel the relief when the field comes back after they move on.

## Goals

- Make goose pressure seasonal and short-windowed: the player should prepare before the flock, not after.
- Show pressure against the break-even threshold before any control is bought.
- Make damage visible on the crop, capped and honestly estimated.
- Keep controls bounded (four per field), temporary and subject to habituation.
- Teach observation hygiene: an old sighting is not a licence to act.

## Where it appears

- **Guided Farm:** `Wildlife` chip with a goose silhouette and pressure band, a Goose detail card, suggestion cards ("Geese are in season near the pond - protect the seedling field"), journal and inbox.
- **Manual:** `More Tools` -> `Crops` / `Wildlife` for scouting and controls; field detail with species and controls.
- **AI cockpit:** a `Wildlife` job view with the observation, threshold, control and damage outcome.

## Core loop

1. **Read** the season wheel and the pressure band before the window opens.
2. **Scout** the field for a fresh count.
3. **Decide** with the threshold card: a control above break-even, nothing below it.
4. **Install** a deterrent and watch its days and habituation.
5. **Review** the damage estimate and the next season's start.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Goose card | Field | Fresh observation, expires in 30 days |
| Install control | Goose card | Field, control | Charges cost, adds control (max 4) |
| View economy | Goose card | Field | Pressure, threshold and control cost |
| Remove control | Control list | Control | Ends its effect |
| View damage | Field detail | Field | Estimated crop loss |
| View season | Goose card | Species | Active window and peak day |

- **Control specificity:** the control is a picker over the farm's deterrents with cost, efficacy and duration per row; the install button shows the running count (`2 of 4`) and the break-even verdict on the same line, and no value is typed.
- **Picker over id:** species, field and control are chosen and labelled by name; the flock badge is text plus icon, never a bare silhouette.

## Screens and panels

- **Goose card:** silhouette, pressure meter, threshold marker, season wheel with the active window and peak, and a `flock` badge during the window.
- **Observation line:** `Scouted day 22 - 14 birds, pressure 0.71` with an age chip and `Scout again`.
- **Threshold card:** break-even in plain words and in ¢.
- **Control list:** type, cost, efficacy, days left, habituation, `Remove`.
- **Damage card:** ¢ and share of crop value, with the 40% cap stated.
- **Season summary:** a sentence such as "Geese are around for the early season; the peak comes later than the active window in this profile" when the numbers disagree - shown, not hidden.
- **Empty state:** "No geese recorded. Scout near water to start a log."

## Feedback and consequences

- **Before install:** cost, efficacy, duration, and a break-even verdict.
- **After install:** journal line, control appears, damage estimate updates next day.
- **Warnings:** flock season opening, pressure rising, stale observation, cap reached, control habituated.
- **Never hide:** that a control is temporary, or that the damage cap exists.
- **In-dialog receipt:** a deterrent install ends on a receipt - control, field, cost, efficacy and days - with `Install another` or `Done`; a refusal ends on the card with its reason and the next action.
- **Deal visible before commitment:** the install button states the deal (`Air cannon on the seedling field - 9,500¢ - about 60% efficacy - 15 days`) and flags out-of-season installs with "geese are not active" before the press.

## Progression and unlocks

- **New player:** first geese on the seedling field after the first spring; guided scouting.
- **Mid game:** multiple species and control rotation.
- **Later:** habitat choices near water, guardian animals, and mastery badges ("Protected the seedling field through the flock", "Never bought below break-even").

## Failure and recovery

- `This sighting is out of season.` -> `Record anyway` or `Scout again`.
- `Observation is stale - 31 days old.` -> `Scout again`.
- `This field already has 4 controls.` -> `Remove one`.
- `Not enough cash.` -> shows the gap and the cheapest control.
- `This control has been habituated.` -> `Replace it`.
- `Already installed on this field.` -> `View it`.
- Nothing is spent on a refusal.

## Workers and automation

- Control installation is a work order with crew and hours.
- A guardian dog appears as a living control with condition and morale.
- AI mode: the cockpit shows whether the model checked the season and the threshold.

## Accessibility and comfort

- Keyboard path from field card -> goose card -> action -> confirm.
- Season and pressure use text plus icons.
- The season wheel has a text summary.
- Units on amounts; tabular figures.
- Reduced motion: static wheel and instant updates.
- Full keyboard path: Tab walks the goose card, the scout action, the threshold card, the control list and Install; Escape closes the detail card back to the field with focus restored.
- At 360 px the goose card and season wheel stack into one column with no horizontal overflow; control rows and Install keep 44 px targets; axe is clean with the card and install dialog open.

## Player mental model and learnability

- **Prerequisites:** the student can scout and read a pressure band, and knows a flock is seasonal.
- **Likely misconception:** geese are a fall problem. The flock window hits seedling fields in spring, and a deterrent bought after the flock has moved on is wasted.
- **First success:** read the season wheel, scout near the pond, and install one deterrent above break-even before the flock peaks.
- **Teaching order:** the season wheel and flock badge, scouting, the threshold card, control duration and habituation, then the damage cap.
- **Safe practice:** the first geese appear on one seedling field with a small flock, and the guided scouting shows the count before any spend.

## Usability risks

- **Buying a deterrent out of season** - prevention: the season summary and the `flock` badge state whether geese are active; recovery: the control list shows the remaining days so a useless purchase is visible.
- **Using a stale count** - prevention: the 30-day expiry disables install; recovery: `Scout again`.
- **Hitting the four-control cap** - prevention: the cap is shown before the install button; recovery: `Remove one`.
- **Trusting the wheel alone when the peak disagrees with the window** - prevention: the season summary sentence explains the mismatch; recovery: both markers stay on the wheel.
- **Installing out of season without noticing** - prevention: the `flock` badge and a "geese are not active" line sit above the install button; recovery: the control list shows the days left so a wasted buy is visible and removable.

## Emotional experience and pacing

- **Before:** anticipation as the flock season opens.
- **During:** urgency while the flock is on the seedling field.
- **After:** relief when the field comes back after they move on.
- **Peak and ending:** the flock badge appearing is the peak; the post-season damage review is the ending. Remove panic from the short window.

## Juice and feedback moments

- **Flock badge appears** (level 2): the goose chip gains the flock marker and the season band lights; reduced motion: static badge; sound: distant honks, opt-in.
- **Deterrent installed** (level 2): the control appears beside the field and the pressure needle settles; reduced motion: instant chip; sound: none.
- **Damage estimate updates** (level 1): the damage card number changes with a plain share of crop value; reduced motion: same; sound: none.

## Open questions

- Is the spring window short enough to feel urgent and long enough to act in?
- Does the mismatch between peak and active window confuse students, or does the summary sentence resolve it?
- Do noisy deterrents deserve a distinct sound identity, or is that noise for a farming game?

## Acceptance criteria

- [ ] A student can scout and decide on a control without reading JSON or a tool name.
- [ ] The goose season and pressure are visible before the window.
- [ ] Damage is a crop effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale-observation rules are enforced with reasons.
- [ ] The result appears in the journal/inbox and a rejection changes nothing.
- [ ] No raw tool name, JSON or control id appears on a player surface; species, field and control are labelled by name.
- [ ] The install ends on a receipt with cost, efficacy and days; the deal line and break-even verdict sit on the button before commitment.
- [ ] An out-of-season install is flagged in words before the press, not only by the wheel's colour; a test names the flag.
- [ ] The damage estimate is labelled an estimate with its cap, never a settled loss; a test names the label.
- [ ] At 360 px the goose card has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, the cap and threshold are engine calibration.
- Control catalog values, habituation and duration are engine and catalog data.
- The active-days window and peak are profile values; the UI renders both.
- Crop damage reaching the lot is engine settlement.
