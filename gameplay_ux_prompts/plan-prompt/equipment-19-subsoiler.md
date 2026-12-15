# Subsoiler - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-19-subsoiler.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

There is a hard layer under this field and you are the only tool that can reach it. You wait for the right moisture, drop the shanks, and feel the ground open. The fuel bill is real, but so is the root zone you just freed.

## Goals

- Make deep compaction a visible, diagnosable problem with a satisfying deep fix.
- Teach the high-draft trade-off: deeper relief costs much more fuel and time.
- Make the moisture window central: deep work in wet soil is worse than not doing it.
- Make depth and shank spacing choices consequential and explainable.
- Keep wear, service, breakdown, repair and lay-up in the same asset page.
- Every pass traceable to compaction and crop response.

## Where it appears

- **Guided Farm:** a "Break the hardpan" card when deep compaction is detected; a **Deep Tillage Planner**; a fuel-cost warning; a root-zone benefit card in the next crop season.
- **Manual:** the subsoiler in the machinery roster; a `till` work-order form with depth, shank spacing, tractor and operator; repair and lay-up forms; the field compaction profile.
- **AI cockpit:** a deep-tillage job view showing compaction before/after, fuel, hours, and the crop-uptake consequence.

## Core loop

1. **Notice** - the field shows a compaction layer at depth with "roots restricted - yield risk".
2. **Choose** - open the planner and check the moisture window.
3. **Adjust** - set depth to reach the layer and spacing to match it; the preview shows fuel, hours, cost and expected relief.
4. **Confirm** - the fuel number is prominent, with a compare to shallow tillage.
5. **See** - the compaction profile opens, and the next season's crop card shows better rooting or water uptake.
6. **Continue** - don't repeat the pass next year unless the layer returns.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease subsoiler | Shop > Machinery | New, used or lease | Cash or lease posts; 7-day lead |
| Attach | Subsoiler card > Attach | 150 hp+ tractor | Attachment bound; 0.5 h charged |
| Deep till | Field card, plan queue | Field, depth, shank spacing, operator | Work order runs; high diesel and hours; compaction relief |
| Service / repair | Subsoiler card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Subsoiler card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Subsoiler | Private or auction | Proceeds or receivable |

- Depth is a slider snapped to the compaction layer, drawn on the track (cm/in); shank spacing is a select of the catalog's spacings with the recommended one defaulted; field, tractor and operator are pickers; the fuel compare updates live beside them.

## Screens and panels

- **Deep Tillage Planner:** field picker with compaction depth, moisture, trafficability and no-till badges; depth slider aligned to the compacted layer; shank-spacing selector; preview of relief, fuel, hours, cost and a "too wet / too shallow" verdict.
- **Compaction profile:** a vertical soil strip with layers, the hardpan highlighted, and a before/after outline.
- **Fuel compare:** "This pass: 84 L. A shallow cultivator would use 22 L but would not reach the layer."
- **Subsoiler asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 7-day lead, 150 hp, 3 m width.
- **Records:** deep-tillage log by field with depth, spacing, fuel and relief.

## Feedback and consequences

- **Before commitment:** the relief estimate, fuel litres and cost, hours, and a moisture warning ("Wet soil smears - wait").
- **After commitment:** the compaction profile changes; the fuel line posts; the crop card carries a rooting note into next season.
- **Cost honesty:** the preview always shows the high fuel line next to the benefit; the player can cancel with no loss.
- **Too shallow:** "This depth stops above the hardpan - no relief" instead of a fake success.
- **Wear:** a worn subsoiler relieves less compaction in the preview.
- **The deal before the trigger:** the preview puts the relief estimate, litres, hours, dollars and the shallow-pass compare in one block with the "too wet / too shallow" verdicts on the same screen, so the expensive pass is never a surprise.
- **In-dialog receipt:** the result stage seals the pass and keeps the settled depth, spacing, litres, hours, cost and the opened compaction profile with "Done" - and a note on when to re-check the layer.

## Progression and unlocks

- Unlocks when deep compaction first appears or after a season of heavy traffic; the first pass is guided with the layer preselected.
- Later unlocks: spacing choice, moisture-window planning, fuel trade-off, repeat-interval guidance.
- Knowledge cards: "Hardpan 101", "Why subsoiling wet soil backfires", "Fuel vs roots".

## Failure and recovery

- **Underpowered tractor:** hp comparison and picker.
- **No-till or policy refusal:** reason plus alternative.
- **Wet or frozen field:** refusal with a next-window estimate.
- **Missing operator:** queue with assignment shortcut.
- **Grounded or broken subsoiler:** out-of-service card, ETA, repair.
- **Uneconomic fuel bill:** a warning with the cost and the expected benefit, not a block; the player may still choose.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-ripped acres, no double fuel, no duplicate relief.

## Workers and automation

- Deep tillage is a crew duty with a tractor-operator requirement; the crew panel shows skill and hours.
- A deep-tillage plan can be queued and delegated; the queue shows the moisture window and will hold the job if conditions are wrong.
- The AI cockpit shows the model's depth/spacing choice, fuel spend and resulting compaction profile.

## Accessibility and comfort

- Keyboard: depth and spacing controls are arrow-key operable; the fuel compare is read before the primary action.
- The compaction strip has a text alternative ("hardpan at 28-36 cm, moderate").
- Warning states use icon + text, not color alone.
- Reduced motion removes profile animation.
- Units shown (cm/in, L, h, hp, m, ac); money with separators.
- At 360 px the compaction strip, depth slider and fuel compare stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- "Deep till" is the visible and accessible name; the fuel compare announces both numbers with their units ("84 litres this pass; 22 litres shallow") rather than bar lengths alone.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be compacted below the surface and that roots need depth.
- **Likely misconception:** any deep pass helps, and wet soil is easier to work. A pass that stops above the hardpan gives no relief, and wet soil smears - the planner must call both out.
- **First success:** relieve a detected hardpan with the guided layer-preselected pass and see the compaction profile open.
- **Teaching order:** read the compaction profile, set depth to the layer, set shank spacing, check moisture, then weigh the fuel cost.
- **Safe practice:** the player can cancel with no loss after reading the fuel line, and a rejected pass does not double-rip or double-charge.

## Usability risks

- **Running too shallow to reach the layer** - prevention: the verdict says "This depth stops above the hardpan - no relief"; recovery: the depth slider is aligned to the compacted layer.
- **Subsoiling wet soil** - prevention: a moisture warning "Wet soil smears - wait" with a next-window estimate; recovery: the queue holds the job until conditions are right.
- **Being surprised by the fuel bill** - prevention: the fuel compare ("84 L vs 22 L shallow, but shallow would not reach the layer") sits beside the relief estimate; recovery: cancel costs nothing.
- **Trusting relief as guaranteed yield** - prevention: the preview calls relief an estimate and the crop card carries a rooting note, not a promise; recovery: next season's crop card compares.
- **A field with no compaction profile greyed out with no reason** - prevention: the row says "no compaction survey"; recovery: the row offers the survey action instead of a silent disable.
- **Reading a missing moisture reading as dry ground** - prevention: no reading shows "moisture unknown - check before deep work", never an implied dry badge; recovery: the planner requires a reading or a probe action.
- **The fuel compare being read after the commit** - prevention: the compare sits above the primary button and is repeated in the confirm line; recovery: cancelling after reading costs nothing.

## Emotional experience and pacing

- **Before:** diagnosis - there is a hidden problem under the field.
- **During:** heavy, deliberate, expensive-feeling work.
- **After:** satisfaction of a freed root zone, tempered by the fuel line.
- **Peak and ending:** the compaction profile opening is the peak; the next-season rooting note is the ending. Remove the waste of a wet, smearing pass.

## Juice and feedback moments

- **Compaction profile opens** (level 2): the hardpan layer thins in the before/after outline; reduced motion: final outline; sound: low rumble, opt-in.
- **Fuel compare** (level 1): the two bars settle side by side with litres; reduced motion: same; sound: none.
- **Too-shallow verdict** (level 1): the depth marker sits above the layer in amber; reduced motion: static; sound: none.
- **Moisture warning** (level 1): the moisture badge turns amber with wait text; reduced motion: same; sound: none.

## Open questions

- Is the fuel-versus-roots trade-off legible with numbers only, or does it need a season-long comparison card?
- How does the game decide a hardpan exists, and can the student see that evidence before the card appears?
- Should shank spacing be a meaningful choice or a fixed recommendation?

## Acceptance criteria

- [ ] A student can relieve deep compaction without reading JSON or a tool name.
- [ ] The fuel cost and the expected benefit are both shown before confirming.
- [ ] A pass too shallow to reach the layer is called out.
- [ ] Wet or frozen ground is refused with a next window.
- [ ] The compaction profile and the crop response are inspectable afterwards.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] Retrying a rejected pass does not double-charge or double-rip.
- [ ] No raw tool name, JSON or id appears on the deep-tillage surface; depth, spacing and field are chosen from labelled controls.
- [ ] Depth and shank spacing are bounded, unit-labelled and defaulted to the compaction layer and the catalog recommendation.
- [ ] The fuel compare is visible above the primary button, and compaction relief is labelled an estimate.
- [ ] A depth that stops above the hardpan shows "no relief", and an unmeasured moisture reading shows "unknown", never dry.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the too-shallow verdict.

## Core dependencies (out of scope)

- The exact compaction-relief, root-uptake and yield response, fuel uplift and draft math are engine-owned.
- Tractor horsepower requirement and working width come from the catalog.
- Depth/tyre calibration exists only if the engine consumes it.
- Repair quotes, downtime and auction economics are engine numbers.
