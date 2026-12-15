# Chisel plow (12 ft) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-17-chisel-plow-12ft.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The field is a mess - residue, a failed stand, hardpan under the surface - and you are the one who resets it. You drop the chisel shanks, feel the ground give, and leave a rough, honest seedbed behind. You also know when not to plow.

## Goals

- Make tillage a deliberate reset: residue incorporation, compaction relief and failed-stand clearing, with visible before/after.
- Teach that depth and pass count matter: a deep pass costs more and does more; a shallow pass should not claim full relief.
- Respect no-till: a no-till field refuses the pass with a clear reason.
- Make moisture and trafficability gates real: wet or frozen ground is refused rather than smeared.
- Keep fuel, hours, wear, service, repair and lay-up in the same flow.
- Every pass traceable to field history.

## Where it appears

- **Guided Farm:** a "Reset this field" card after harvest or a failed stand; a **Tillage Planner** with depth and passes; a no-till refusal card; a residue/compaction before-after card.
- **Manual:** the plow in the machinery roster; a `till` work-order form with field, depth, passes, tractor and operator; repair and lay-up forms; field soil panel.
- **AI cockpit:** a tillage job view showing the chosen field, depth, passes, acres, fuel, resulting residue/compaction, and any refusal.

## Core loop

1. **Notice** - the field card shows "Heavy residue - 82%" and "Compaction: moderate", or "Failed stand - replant blocked".
2. **Choose** - open the planner and confirm the field is not no-till.
3. **Adjust** - set depth and pass count; the preview updates residue incorporation, compaction relief, fuel and time.
4. **Confirm** - the preview shows acres, hours, diesel, cost, and the expected soil change.
5. **See** - the field panel updates residue and compaction, the failed stand is cleared, and the ledger posts.
6. **Continue** - plant the prepared field, or let it rest if moisture was marginal.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease plow | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead |
| Attach | Plow card > Attach | 150 hp+ tractor | Attachment bound; 0.5 h charged |
| Till | Field card, plan queue | Field, depth, passes, operator | Work order runs; diesel and hours charged; soil state changes |
| Service / repair | Plow card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Plow card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Plow | Private or auction | Proceeds or receivable |

- Depth is a slider bounded to the plow's working range (in/cm, step 1, default at the recommended band for the compacted layer) and passes are a whole-number stepper (1-3, default 1); field, tractor and operator are pickers, and the preview recomputes with units on every number at each change.

## Screens and panels

- **Tillage Planner:** field picker with residue, compaction, moisture and no-till badges; depth slider with a recommended band; pass count; live preview of residue incorporated, compaction relief, hours, fuel and cost.
- **Before/after strip:** two small soil-profile bars showing residue on top and compaction layers, animating from old to forecast state.
- **No-till refusal card:** "This field is managed no-till. Chisel plowing would break the rotation." with the alternative (plant directly, or change the field's tillage policy elsewhere).
- **Plow asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 150 hp, 3.7 m width.
- **Records:** tillage log by field with depth, passes, fuel and outcome.

## Feedback and consequences

- **Before commitment:** acres, hours, diesel, cost, residue change, compaction change, and warnings for wet/frozen ground or a no-till field.
- **After commitment:** field history records the pass; the residue and compaction meters move; a failed stand disappears and replant becomes legal.
- **Depth honesty:** a shallow pass shows a small relief number, not the deep-pass result.
- **Wet/frozen:** refused with "Soil is too wet - plowing now smears and compacts" and a next-window estimate.
- **Wear:** a low-condition plow shows slower acres and higher fuel in the preview.
- **The deal before the trigger:** the preview shows depth, passes, acres, hours, litres, dollars and the residue/compaction delta in one block, with the wet/frozen and no-till verdicts attached to the same block rather than discovered on submit.
- **In-dialog receipt:** the result stage seals the pass and keeps the settled depth, passes, acres, fuel, hours, cost and the new residue/compaction readings with "Another pass" and "Go plant".

## Progression and unlocks

- Unlocks at the first harvest or failed stand; the first pass is guided with a recommended depth.
- Later unlocks: pass count, depth trade-offs, no-till policy reading, failed-stand recovery, service and repair.
- Knowledge cards: "Residue vs seedbed", "When to plow a failed stand", "No-till is a promise".

## Failure and recovery

- **Underpowered tractor:** hp comparison and picker.
- **No-till field:** refusal with the alternative.
- **Wet or frozen field:** refusal with a next-window estimate.
- **Missing operator:** queue with "Assign an operator".
- **Grounded or broken plow:** out-of-service card, ETA, repair.
- **Failed cold start / rejected repair / failed auction:** unchanged state, next step.
- **Retry:** no double-tilled acres, no double fuel charge, no duplicate soil change.

## Workers and automation

- Tillage is a crew duty with a tractor-operator requirement; the crew panel shows assignment and hours.
- A tillage plan can be queued per field and delegated; the queue shows each field's state and the resulting soil change.
- The AI cockpit shows each pass as a step with depth, fuel, and before/after soil state.

## Accessibility and comfort

- Keyboard: the depth slider and pass stepper are arrow-key operable; the preview is always visible before the primary Till button.
- Residue/compaction meters use labels and patterns, not color alone.
- Reduced motion removes the soil-profile animation.
- Units shown (ac, in/cm, h, L, hp, m); money with separators.
- The before/after strip has a text summary alternative.
- At 360 px the planner's depth slider, pass stepper and preview rows stack with no horizontal overflow, and every control is a 44 px target; axe is clean with the planner open.
- The planner's accessible names match the visible labels ("Depth", "Passes", "Till"), and the residue/compaction meters expose their values as text for screen readers.

## Player mental model and learnability

- **Prerequisites:** the student has harvested or lost a stand and knows a field can have residue and compaction.
- **Likely misconception:** plowing is always good, and deeper is always better. No-till fields refuse the pass, wet ground smears, and a shallow pass gives small relief - the planner must say each of these.
- **First success:** run the guided recommended-depth pass on a residue-heavy field and watch the residue and compaction meters move.
- **Teaching order:** when to reset a field, depth and pass count, no-till respect, moisture gates, then service and lay-up.
- **Safe practice:** a rejected pass does not double-till or double-charge, and the before/after strip shows the forecast before committing.

## Usability risks

- **Plowing a no-till field** - prevention: the refusal card explains "Chisel plowing would break the rotation" with the alternative; recovery: plant directly or change the tillage policy elsewhere.
- **Plowing wet or frozen ground** - prevention: the refusal names smearing and compaction plus a next-window estimate; recovery: wait for the window shown.
- **Expecting deep-pass relief from a shallow pass** - prevention: the preview shows the small relief number for the shallow depth; recovery: the depth slider's recommended band reaches the compaction layer.
- **Reading fuel and cost as estimates with no basis** - prevention: the preview shows litres, hours and dollars together; recovery: the field history records the actual post.
- **A field greyed out in the picker with no reason** - prevention: disabled fields keep the reason on the row ("no-till", "too wet", "frozen"); recovery: the row links to the alternative (plant directly, wait for the window).
- **A missing residue or compaction reading treated as zero** - prevention: an unsurveyed field shows "not measured" instead of a 0% bar; recovery: the field panel offers a survey before planning.
- **Losing the planned depth on a refusal** - prevention: the planner keeps field, depth and passes after a wet/no-till refusal; recovery: the window banner reopens the same draft.

## Emotional experience and pacing

- **Before:** resolve - the field is messy and you are the one who resets it.
- **During:** weighty, deliberate work, with the depth decision front and center.
- **After:** satisfaction as the field reads clean and replant becomes legal.
- **Peak and ending:** the before/after soil strip flipping is the peak; the residue/compaction update is the ending. Remove the guilt of plowing when it was the wrong move.

## Juice and feedback moments

- **Pass runs** (level 2): the soil strip animates from old to forecast state and residue chunks disappear; reduced motion: final strip; sound: engine load, opt-in.
- **Failed stand cleared** (level 2): the replant-blocked chip disappears; reduced motion: instant; sound: none.
- **No-till refusal** (level 1): the refusal card shows the rotation reason and alternative; reduced motion: same; sound: none.
- **Wet-ground warning** (level 1): the moisture badge turns amber with the wait text; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between a shallow tillage pass and a deep compaction fix?
- Is 150 hp a fair gate for a 12 ft chisel plow in the game's tractor lineup?
- Should the game ever reward NOT plowing a field, and how would it show that?

## Acceptance criteria

- [ ] A student can plow a field and see the soil change without reading JSON or a tool name.
- [ ] A no-till field is refused with a reason and an alternative.
- [ ] Wet or frozen ground is refused.
- [ ] Depth and pass count visibly change the preview and the result.
- [ ] Cleared failed stand permits replanting.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The tillage log is inspectable and persists across the season.
- [ ] Retrying a rejected pass does not double-charge or double-till.
- [ ] No raw tool name, JSON or id appears on the tillage surface; field, tractor and operator are pickers with human labels.
- [ ] Depth and passes are bounded controls with units and defaults, and every preview number (acres, litres, hours, dollars) carries its unit.
- [ ] A disabled field keeps its reason on the row ("no-till", "too wet", "frozen") instead of silently disappearing from the picker.
- [ ] The deal is visible before Till, and the receipt keeps the settled acres, fuel, cost and new residue/compaction readings.
- [ ] At 360 px the planner has no horizontal overflow with 44 px targets, and axe is clean; a test names the retry guard (one fuel post, one soil change).

## Core dependencies (out of scope)

- The exact residue-incorporation, compaction-relief and seedbed math, fuel burn and crop-yield response are engine-owned.
- Tractor horsepower requirement and working width come from the catalog.
- Depth calibration exists only if the engine consumes it; otherwise show depth as a setting with its modeled effect and no calibration promise.
- Repair quotes, downtime and auction economics are engine numbers.
