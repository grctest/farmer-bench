# Roller - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-21-roller.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The seed is in the ground and the surface is starting to crust. You roll the field at exactly the right moment, the soil firms around the seed, and the seedlings come through instead of fighting their way out. It is a small machine with a big, quiet effect.

## Goals

- Make crusting and emergence a visible problem the roller can fix.
- Teach the timing window: rolling too early or too late is not the same as rolling in the window.
- Make the pass's before/after emergence risk clear and attributable.
- Keep the roller's wear, service, breakdown, repair and lay-up in the same asset page.
- Be honest about what a roller is not: no fake calibration, no invented settings.
- Every pass traceable to the crop outcome.

## Where it appears

- **Guided Farm:** a "Crust forming" card after planting when the crust index rises; a **Rolling Planner** with a window indicator; a before/after emergence card.
- **Manual:** the roller in the machinery roster; a `roll` work-order form with field, tractor and operator; repair and lay-up forms; field surface panel.
- **AI cockpit:** a rolling job view showing the crust index at decision time, the window, acres, fuel, and the resulting stand forecast.

## Core loop

1. **Notice** - the field card shows "Surface crusting - emergence at risk" and a window chip "Roll in the next 2 days".
2. **Choose** - open the planner and confirm the field is trafficable.
3. **Adjust** - optionally set speed/ballast if exposed; the preview shows crust relief, fuel, hours and cost.
4. **Confirm** - review the before/after stand forecast and any "outside the window" warning.
5. **See** - the crust index falls, the emergence forecast improves, and the ledger posts.
6. **Continue** - monitor the stand check; don't roll again without a reason.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease roller | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead |
| Attach | Roller card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Roll | Field card, plan queue | Field, speed/ballast if exposed, operator | Work order runs; diesel and hours charged; crust state changes |
| Service / repair | Roller card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Roller card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Roller | Private or auction | Proceeds or receivable |

- No speed or ballast control is drawn unless the engine models it; if one exists it is bounded with an engine default. Field, tractor and operator are pickers, and the window chip is read-only and dated ("roll by day 3").

## Screens and panels

- **Rolling Planner:** field picker with crust index, crop stage, moisture and trafficability; a window indicator (in window / too early / too late); preview of emergence gain, fuel, hours and cost.
- **Crust card:** a simple index and a plain explanation ("A hard crust traps seedlings").
- **Before/after emergence strip:** two small bars for stand forecast, with the reason.
- **Roller asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 6.1 m width. If the player already owns one, the card shows owned units and lets them name a second unit rather than silently duplicating a row.
- **Records:** rolling log by field.

## Feedback and consequences

- **Before commitment:** acres, hours, diesel, cost, expected crust relief, emergence gain, and a window warning.
- **After commitment:** the field's crust index drops, the stand forecast improves, and the log records whether the pass was in-window.
- **Out of window:** the pass still runs but shows "little benefit - outside the crusting window" and the result confirms it.
- **Wrong crop or stage:** refused or clearly consequential, never silently ignored.
- **Wear:** a low-condition roller covers fewer acres and shows a weaker effect in the preview.
- **The deal before the trigger:** the preview shows acres, hours, litres, dollars, expected crust relief and emergence gain next to the window verdict, so an out-of-window pass is visibly cheap-but-pointless before it is confirmed.
- **In-dialog receipt:** the result stage seals the pass and keeps the settled acres, fuel, hours, cost, the window status and the new emergence forecast with "Done".

## Progression and unlocks

- Unlocks after the first planting when crusting first appears; the first roll is guided with the window highlighted.
- Later unlocks: timing judgment, speed/ballast if exposed, multiple units, service and repair.
- Knowledge cards: "What crusting does", "The rolling window", "When not to roll".

## Failure and recovery

- **Underpowered tractor:** hp comparison and picker.
- **Untrafficable field:** refusal with next window.
- **Missing operator:** queue with assignment shortcut.
- **Grounded or broken roller:** out-of-service card, ETA, repair.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-rolled acres, no double fuel, no duplicate crust change.

## Workers and automation

- Rolling is a crew duty; the crew panel shows assignment and hours.
- A "roll after planting if crust index rises" policy can be delegated, with a window guard. Every automatic pass logs the crust index and the window.
- The AI cockpit shows each pass and the stand outcome.

## Accessibility and comfort

- Keyboard: the planner is fully operable; the primary Roll action follows the preview.
- The window indicator uses words and icons, not color alone.
- Reduced motion removes field-map animation.
- Units shown (ac, h, L, hp, m); the crust index is explained in plain language.
- The emergence strip has a text summary.
- At 360 px the window chip, emergence strip and preview stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- The window indicator announces "in window", "too early" or "too late" as text, and "Roll" matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has planted a field and knows seedlings must break through the surface.
- **Likely misconception:** any roll helps, or more rolling is better. The crusting window matters more than the pass itself, and out-of-window passes give little benefit.
- **First success:** roll a crusted field inside the window and watch the emergence forecast improve.
- **Teaching order:** what crusting does, the window, the before/after emergence strip, then speed/ballast only if exposed.
- **Safe practice:** a rejected pass does not double-roll or double-charge, and an out-of-window pass is labeled low-benefit before it runs.

## Usability risks

- **Rolling outside the window** - prevention: the window indicator says too early / in window / too late before confirm; recovery: the result is honestly labeled "little benefit - outside the crusting window".
- **Rolling the wrong crop or stage** - prevention: refused or clearly consequential with a reason; recovery: the field card shows why.
- **Looking for a calibration control that does nothing** - prevention: none is drawn, per the honest-roller rule; recovery: the asset page explains the roller has no live settings beyond what the engine models.
- **Expecting a guaranteed stand gain** - prevention: the emergence strip is labeled a forecast; recovery: the stand check after emergence shows the result.
- **A field greyed out with no reason** - prevention: disabled fields say why ("not trafficable", "wrong stage", "no crust"); recovery: the row names the next valid step.
- **A missing crust reading read as no crusting** - prevention: an unmeasured field shows "crust not measured", not a 0 index; recovery: the field panel offers a scouting check before planning.
- **The low-benefit pass feeling like a successful one** - prevention: the out-of-window result is labelled "little benefit" on the receipt; recovery: the log records the window status so it is not repeated blindly.

## Emotional experience and pacing

- **Before:** concern - the surface is crusting and the seedlings are trapped.
- **During:** a quick, careful, well-timed action.
- **After:** quiet satisfaction as the forecast improves.
- **Peak and ending:** the emergence forecast rising is the peak; the stand check is the ending. Remove the regret of a mistimed pass.

## Juice and feedback moments

- **Crust relieved** (level 2): the crust index falls and the emergence bars widen; reduced motion: final bars; sound: roller hum, opt-in.
- **Window indicator** (level 1): a band marker moves from amber to green; reduced motion: text only; sound: none.
- **Out-of-window result** (level 1): a low-benefit note is recorded in the log; reduced motion: same; sound: none.
- **Second unit owned** (level 1): the shop card lists owned units rather than duplicating a row; reduced motion: same; sound: none.

## Open questions

- Is the crusting window observable from the field card, or does the student need a tooltip to know when to roll?
- Should an out-of-window pass ever be blocked, or is honest labeling enough?
- Does owning a second roller ever matter, or is one enough?

## Acceptance criteria

- [ ] A student can roll a crusted field and see the emergence benefit without reading JSON or a tool name.
- [ ] The window (too early / in window / too late) is visible before confirming.
- [ ] An out-of-window pass is honestly labeled as low-benefit.
- [ ] No fake calibration control is shown for the roller.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The rolling log records the window and the result.
- [ ] Retrying a rejected pass does not double-charge or double-roll.
- [ ] No raw tool name, JSON or id appears on the rolling surface, and no calibration or setting control is rendered when the engine has no consumer for it.
- [ ] The window status ("too early / in window / too late") is visible before Roll, and an out-of-window pass is labelled low-benefit on the receipt and in the log.
- [ ] An unmeasured crust index shows "not measured", not zero.
- [ ] The deal (acres, hours, litres, dollars, emergence gain) is visible before Roll, and the receipt keeps the settled result.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the honest-roller rule (no fake setting).

## Core dependencies (out of scope)

- The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned.
- Working width and tractor requirement come from the catalog.
- Any roller-specific setting (ballast, speed) should appear only if the engine models it.
- Repair quotes, downtime and auction economics are engine numbers.
