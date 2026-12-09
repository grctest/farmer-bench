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

## Acceptance criteria

- [ ] A student can roll a crusted field and see the emergence benefit without reading JSON or a tool name.
- [ ] The window (too early / in window / too late) is visible before confirming.
- [ ] An out-of-window pass is honestly labeled as low-benefit.
- [ ] No fake calibration control is shown for the roller.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The rolling log records the window and the result.
- [ ] Retrying a rejected pass does not double-charge or double-roll.

## Core dependencies (out of scope)

- The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned.
- Working width and tractor requirement come from the catalog.
- Any roller-specific setting (ballast, speed) should appear only if the engine models it.
- Repair quotes, downtime and auction economics are engine numbers.
