# Subsoiler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-19-subsoiler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a real deep-rip seam (depth must reach below 25 cm, shank spacing changes relief, deep passes raise draft fuel), but the dashboard hides it: the deep arguments sit under "More options", there is no compaction profile, no moisture-window verdict and no shallow-pass fuel compare, so the expensive, high-stakes pass is the least explained one.

## What the prompt asks for

- Make deep compaction a visible, diagnosable problem with a satisfying deep fix.
- Teach the high-draft trade-off: deeper relief costs much more fuel and time.
- Make the moisture window central: deep work in wet soil is worse than not doing it.
- Make depth and shank spacing consequential and explainable.
- Keep wear, service, breakdown, repair and lay-up on the same asset page.
- Trace every pass to compaction and crop response.
- Guided Farm: a "Break the hardpan" card when deep compaction is detected, a Deep Tillage Planner, a fuel-cost warning and a root-zone benefit card next season.
- Manual: the subsoiler in the roster, a `till` form with depth, shank spacing, tractor and operator, repair and lay-up forms, and the field compaction profile.
- AI cockpit: a deep-tillage job view with compaction before/after, fuel, hours and the crop-uptake consequence.
- Failure recovery: underpowered tractor, no-till refusal, wet/frozen refusal, missing operator, grounded subsoiler, an uneconomic-fuel warning that does not block, and a retry without double fuel or double relief.
- Accessibility: arrow-key depth and spacing, fuel compare read before the primary action, a text alternative for the compaction strip, icon+text warnings, and announced litre values.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Subsoiler as a distinct machine with power, width and lead | partial | partial | no | Catalog row: 150 hp, 3 m, 5 km/h, $9,000 new, 7-day lead (`equipment.json:358-384`); dealer list and buy buttons (`shop-dialog.tsx:245-311,400-423`); power check inside the machine desk only (`machine-dossier.ts:1163-1222`) |
| Deep-till settings (depth, shank spacing) on the form | partial | partial | no | Not in the action's `extraInputs` (`action-catalog.ts:165-175`); only reachable as schema fields under "More options" (`action-dialog.tsx:180-215`), though the engine validates them (`registry-work-orders.ts:792-860`) |
| Relief math that rewards reaching the layer | partial | partial | no | `deepReach = (depth-25)/20`, spacing factor, `deepRelief`, compaction and rooting depth updates (`crop-operations.ts:1903-1948`); invisible in the UI |
| Fuel uplift shown for a deep pass | partial | partial | no | Deep draft uplift capped at 15% (`machinery-system.ts:975-1005`); the preview shows the engine cost but no shallow-pass compare (`action-dialog.tsx:427-530`) |
| Moisture window and wet-soil warning | partial | partial | no | Soil-water gauge with field capacity and wilting point, trafficability reason on the environment board (`field-desk.tsx:1204-1317`); moisture warning in `fieldConditions` (`machine-dossier.ts:1260-1285`) |
| Compaction profile before/after | no | no | no | Only a compaction warning string in `fieldConditions` (`machine-dossier.ts:1300-1310`); no vertical profile or layer view |
| No-till / policy refusal | no | partial | no | `TILLAGE_SYSTEM_CONFLICT` from the engine (`registry-work-orders.ts:531-545`); policy table (`tillage-policy.ts:74-110`); shown after the fact in the banner (`outcome-banner.tsx:487-511`) |
| Calibration with consequence | partial | partial | no | Depth gauge is `cultivator_depth` with a stale-depth consequence (`machine-dossier.ts:442-443,795-873`; `equipment-desk.tsx:1662-1745`) |
| Wear, service, repair, lay-up, auction | partial | partial | no | Dossier, repair quote, resume plan, service marker, auction impact (`equipment-desk.tsx:560-760,1755-1830`); condition warnings in the machine plan (`machine-plan.ts:76-112`) |
| Deep-tillage log per field | no | no | no | Work orders listed generically (`work-orders-desk.tsx:240-360`); no log with depth, spacing, fuel and relief |
| Retry guard (no double fuel or relief) | no | partial | no | Engine settles once; the plan tray shows the staged entry but no retry state (`plan-tray.tsx:22-127`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The deep-rip controls are hidden. `deepDepthCm`, `shankSpacingCm` and their aliases are validated and priced (`registry-work-orders.ts:792-860`) but are not first-class inputs of the `till` action (`action-catalog.ts:165-175`), so a student would have to open "More options" and type raw argument names to use the subsoiler as intended.
- No compaction diagnosis. The engine keeps `deepCompaction` and a rooting depth (`crop-operations.ts:1930-1948`) and `fieldConditions` can warn "Compaction recorded" (`machine-dossier.ts:1300-1310`), but the field desk shows water and microclimate only (`field-desk.tsx:1204-1317`) - there is no layer strip, hardpan depth or "roots restricted" line.
- The too-shallow case is silent in the UI. At a depth that stops above the layer the engine simply gets small `deepReach` (`crop-operations.ts:1907-1916`); nothing says "no relief" before commit.
- No fuel compare. The deep pass costs more draft fuel (`machinery-system.ts:975-1005`) and the preview shows the dry-run cost, but there is no "this pass 84 L vs 22 L shallow, but shallow would not reach the layer" line (`action-dialog.tsx:427-530`).
- Moisture is shown as a soil-water gauge, not as a deep-work window. There is no "Wet soil smears - wait" verdict tied to the till action, and the trafficability reason only appears on the environment board (`field-desk.tsx:1204-1317`).
- Shank spacing has no visible source. The engine accepts a spacing with bounds (`registry-work-orders.ts:830-850`), but there is no catalog-backed select or recommendation in the UI.
- The field picker has no reason on disabled rows (`entity-options.ts:141-157,175-180`), so no-till and wet fields are refused after submit.
- No deep-tillage log or next-season rooting note; the crop response is not carried anywhere the player can compare it.
- The subsoiler's wear and structural-break risk are engine-side (`machinery-system.ts:440-520`) but no surface connects a low-condition subsoiler to less relief in the preview.

## Proposed UX

- **Break the hardpan card (Guided Farm, field-scoped)**: when deep compaction is detected: "Hardpan at 28-36 cm · roots restricted · yield risk", one verb `Deep till`, one quiet `Survey first` when the profile is missing.
- **Deep Tillage Planner sheet**: field header with crop, stage, acres, policy badge, compaction layer, moisture, trafficability; depth control with the layer drawn on the track and a marker when the chosen depth sits above it; shank-spacing select with the catalog recommendation defaulted; moisture verdict attached to the same block.
- **Compaction profile strip**: a vertical soil strip with layers, the hardpan highlighted, a forecast outline and a text alternative ("hardpan at 28-36 cm, moderate; forecast light after this pass").
- **Fuel compare**: two labelled bars - "This pass: 84 L" and "Shallow cultivator: 22 L, would not reach the layer" - placed above the primary button and repeated in the confirm line.
- **Deal block before Deep till**: relief estimate (labelled), litres, hours, dollars, shallow compare, and the "too wet / too shallow / no-till" verdicts in the same block.
- **Uneconomic warning**: when cost per relief unit is high, a non-blocking amber line "This pass costs $X for an estimated Y relief - worth it only if the layer limits this crop", never a block.
- **No-till card**: "This field is managed no-till" with `Plant directly` and `Change tillage policy`.
- **Wet-soil card**: "Wet soil smears - wait" with the next window; the queue can hold the job.
- **Receipt stage**: seal, settled depth, spacing, litres, hours, cost, the opened compaction profile and `Done`, plus "re-check in N seasons" guidance (a reminder, not an engine promise).
- **Next-season rooting note**: on the crop card, "Rooting depth raised to X cm by last season's deep pass" with the actual field value.
- **Subsoiler asset page**: condition ring, hours, service due, attached tractor with hp check, structural-break history if published, repair and lay-up.
- Primary flow: compaction notice -> planner -> depth to layer -> spacing -> moisture check -> fuel compare -> Deep till -> receipt -> profile -> next-season note.

## Data and server needs

- Project `deepCompaction`, `compaction` by layer (or a bounded layer list), `rootingDepthCm` and the survey state into `TurnContext.fields`; the profile cannot be drawn from a warning string.
- Expose `deepDepthCm` and `shankSpacingCm` as first-class inputs with engine bounds, defaults and the catalog spacing list.
- Add a typed till preview payload: deep relief estimate, fuel litres, hours, cost, shallow-pass compare, moisture verdict and no-till verdict.
- Return moisture/no-till refusals as structured dry-run data with the next window and the alternative.
- Publish the subsoiler's condition effect on relief and fuel in the preview so a worn implement is honest.
- Project a deep-tillage history slice (field, day, depth, spacing, litres, relief) and the next-season rooting note.
- Disable field rows with a reason instead of accepting and rejecting.

## Accessibility

- Depth and spacing are arrow-key operable; the layer marker has a text value, not just a tick on the track.
- The compaction strip has a text alternative and does not rely on colour; warning states use icon + text.
- The fuel compare sits above the primary button in DOM order and announces both numbers with units ("84 litres this pass; 22 litres shallow").
- Reduced motion removes profile animation; the final outline and numbers remain.
- Units shown (cm, L, h, hp, m, ac); money with separators.
- At 360 px the strip, depth control and fuel compare stack without horizontal overflow; targets are 44 px; axe is clean with the planner open.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be compacted below the surface and that roots need depth.
- **Likely misconception:** any deep pass helps and wet soil is easier to work. A pass that stops above the hardpan gives no relief and wet soil smears, so the planner must call out both on the same screen as the depth control.
- **First success:** relieve a detected hardpan with the guided layer-preselected pass and see the profile open.
- **Teaching order:** read the profile -> set depth to the layer -> set spacing -> check moisture -> weigh the fuel cost.
- **Safe practice:** the player can cancel with no loss after reading the fuel line, and a refused pass does not double-rip or double-charge.

## Usability risks

- **Running too shallow to reach the layer** - prevention: the verdict says "This depth stops above the hardpan - no relief" and the layer marker sits below the chosen depth; recovery: the depth control aligns to the layer.
- **Subsoiling wet soil** - prevention: the moisture verdict "Wet soil smears - wait" with a next window; recovery: the queue holds the job until conditions are right.
- **Being surprised by the fuel bill** - prevention: the fuel compare sits beside the relief estimate and repeats in the confirm line; recovery: cancelling costs nothing.
- **Trusting relief as guaranteed yield** - prevention: relief is labelled an estimate and the crop card carries a rooting note, not a promise; recovery: next season's crop card compares.
- **A field with no compaction survey greyed out with no reason** - prevention: the row says "no compaction survey"; recovery: the row offers the survey action.

## Emotional experience and pacing

- **Before:** diagnosis - there is a hidden problem under the field.
- **During:** heavy, deliberate, expensive-feeling work.
- **After:** the satisfaction of a freed root zone, tempered by the fuel line.
- **Peak and ending:** the compaction profile opening is the peak; the next-season rooting note is the ending. Remove the waste of a wet, smearing pass.

## Juice and feedback moments

- **Compaction profile opens** (level 2): the hardpan thins in the before/after outline; reduced motion: final outline; sound: low rumble, opt-in.
- **Fuel compare settles** (level 1): two bars land side by side with litres; reduced motion: same; sound: none.
- **Too-shallow verdict** (level 1): the depth marker sits above the layer in amber; reduced motion: static; sound: none.
- **Moisture warning** (level 1): the moisture badge turns amber with wait text; reduced motion: same; sound: none.

## Open questions

- Is the fuel-versus-roots trade-off legible with numbers only, or does it need a season-long comparison card?
- How does the game decide a hardpan exists, and can the student see that evidence before the card appears?
- Should shank spacing be a meaningful choice or a fixed recommendation?

## Acceptance criteria

- [ ] A student can relieve deep compaction without reading JSON or a tool name.
- [ ] Fuel cost and expected benefit are both shown before confirming.
- [ ] A pass too shallow to reach the layer is called out.
- [ ] Wet or frozen ground is refused with a next window.
- [ ] The compaction profile and crop response are inspectable afterwards.
- [ ] Fuel, hours, condition and cash each change exactly once per pass.
- [ ] Retrying a rejected pass does not double-charge or double-rip.
- [ ] No raw tool name, JSON or id appears; depth, spacing and field are labelled controls.
- [ ] Depth and spacing are bounded, unit-labelled and defaulted to the layer and the catalog recommendation.
- [ ] The fuel compare is above the primary button, and relief is labelled an estimate.
- [ ] A depth above the hardpan shows "no relief", and an unmeasured moisture reading shows "unknown", never dry.
- [ ] At 360 px the planner has no horizontal overflow, axe is clean, and a test names the too-shallow verdict.

## Core dependencies (out of scope)

- The exact compaction-relief, root-uptake and yield response, fuel uplift and draft math are engine-owned.
- Tractor horsepower requirement and working width come from the catalog.
- Depth calibration exists only if the engine consumes it.
- Repair quotes, downtime and auction economics are engine numbers.
