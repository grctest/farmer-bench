# Chisel plow (12 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-17-chisel-plow-12ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already models residue incorporation, compaction relief, depth/pass honesty, no-till refusal and failed-stand clearing, but the dashboard compresses all of it into one generic `till` form: there is no planner, no before/after soil view, no no-till card and no per-field tillage log, so the player cannot see what the pass did or why a field refused it.

## What the prompt asks for

- Make tillage a deliberate reset: residue incorporation, compaction relief and failed-stand clearing, with a visible before/after.
- Teach that depth and pass count matter: deeper costs more and does more; a shallow pass must not claim full relief.
- Respect no-till: a no-till field refuses the pass with a clear reason and an alternative.
- Make moisture and trafficability real gates: wet or frozen ground is refused rather than smeared.
- Keep fuel, hours, wear, service, repair and lay-up in the same flow.
- Trace every pass to field history.
- Guided Farm: a "Reset this field" card after harvest or a failed stand, a Tillage Planner with depth and passes, a no-till refusal card, a residue/compaction before-after card.
- Manual: the plow in the machinery roster, a `till` work-order form with field, depth, passes, tractor and operator, repair and lay-up forms, a field soil panel.
- AI cockpit: a tillage job view with field, depth, passes, acres, fuel, resulting residue/compaction and any refusal.
- Failure recovery: underpowered tractor, no-till, wet/frozen, missing operator, grounded plow, and a retry that never double-tills or double-charges.
- Accessibility: arrow-key depth and passes, preview before the primary button, patterned meters, reduced motion, units, 360 px stacking and matching accessible names.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chisel plow as a distinct machine with power and width | partial | partial | no | Catalog row: 150 hp, 3.7 m, $14,000 new, lead 0 (`equipment.json:304-329`); dealer list and buy buttons (`shop-dialog.tsx:245-311,400-423`); power check only inside the machine desk (`machine-dossier.ts:1163-1222`) |
| Till action with field, depth and passes | partial | partial | no | `till` action with `depthCm` and `passes` (`action-catalog.ts:165-175`); no chisel-plow-specific label, no recommended depth band |
| Depth/pass honesty in the preview | partial | partial | no | Engine derives seedbed quality, residue retention and compaction retention from depth and passes (`crop-operations.ts:1837-1905`); the dialog preview is the engine dry run with no soil-delta summary (`action-dialog.tsx:427-530`) |
| No-till refusal with reason and alternative | no | partial | no | Engine refuses with `TILLAGE_SYSTEM_CONFLICT` and the policy reason (`registry-work-orders.ts:531-545`; `tillage-policy.ts:74-110`); the refusal arrives after submit, and the outcome banner can show the policy and next window (`outcome-banner.tsx:487-511`) |
| Wet/frozen ground refusal | partial | partial | no | Environment board shows trafficability and its reason (`field-desk.tsx:1204-1317`); condition warnings incl. frozen soil and moisture exist in machine/pest desks (`machine-dossier.ts:1253-1350`); the till form does not pre-check them |
| Failed stand cleared, replant legal | partial | partial | no | Engine clears a failed stand on a till pass (`crop-operations.ts:1965-1998`); stand card shows the replant chip (`field-stand-card.tsx:397-560`); nothing says the till pass is what clears it |
| Residue and compaction readable per field | no | no | no | No residue or compaction meter in the field desk; the only compaction readout is a warning string inside `fieldConditions` (`machine-dossier.ts:1300-1310`) |
| Depth gauge calibration with consequence | partial | partial | no | Calibration board with due day, overdue tone, consequence and Calibrate CTA (`machine-dossier.ts:795-873,442-443`; `equipment-desk.tsx:1662-1745`); not linked from the till form |
| Machine condition, fuel, service, repair, auction | partial | partial | no | Dossier, repair quote, resume plan, service marker and auction impact assembled in the machinery desk (`equipment-desk.tsx:560-760`); machine plan warns on low condition (`machine-plan.ts:76-112`) |
| Tillage log per field | no | no | no | Work orders are listed generically (`work-orders-desk.tsx:240-360`); no tillage history by field with depth, passes, fuel and outcome |
| Retry guard (one fuel post, one soil change) | no | partial | no | Engine settles once per order; the UI shows no retry state beyond the plan tray (`plan-tray.tsx:22-127`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- One verb for three machines. The `till` definition is "Prep a field (till)" (`action-catalog.ts:165-175`); a chisel plow, a cultivator and a subsoiler all land on the same form, so the depth band, the residue goal and the compaction target are never tailored to the implement.
- Depth and passes are generic schema numbers. They get min/max from the tool schema (`action-catalog.ts:2232-2253`) and the engine validates depth 0-20 cm and passes 1-3 (`registry-work-orders.ts:546-581`), but no recommended band, no "reaches the compacted layer" marker and no live residue/compaction delta is shown.
- The deep-rip arguments are effectively hidden. `deepDepthCm`/`shankSpacingCm` are not in the action's `extraInputs` (`action-catalog.ts:165-175`), so they only appear under "More options" as raw schema fields, even though the engine validates and prices them (`registry-work-orders.ts:792-860`).
- No reason on a disabled field. Field choices carry acres, crop, stage, trafficability and soil water (`entity-choices.ts:38-108`), but the entity option list is a plain id/label list (`entity-options.ts:141-157,175-180`), so a no-till or wet field is offered and rejected later.
- The no-till refusal is post-hoc. `TILLAGE_SYSTEM_CONFLICT` is returned on submit (`registry-work-orders.ts:531-545`); the friendly policy and next-window text only appears in the outcome banner after the fact (`outcome-banner.tsx:487-511`).
- No soil before/after. The field desk shows water, ponding, drainage, microclimate and the spray stop (`field-desk.tsx:1204-1317`); the stand card shows emergence and crust (`field-stand-card.tsx:397-560`); nothing shows residue on top or compaction layers.
- The machinery desk is a deep single page: dossier, quotes, bookings, calibration, resume and auction sections (`equipment-desk.tsx:560-760,1662-1830`) - rich for a mechanic, but not a place a student would find the one number the pass changes.
- No tillage log. The player cannot answer "what did I do to this field last season" except by reading transient work orders (`work-orders-desk.tsx:240-360`).
- The calibration consequence for `cultivator_depth` is written on the machinery desk (`machine-dossier.ts:442-443`), not next to the depth control where it would change a decision.

## Proposed UX

- **Reset this field card (Guided Farm, field-scoped)**: shown after harvest, a failed stand or heavy residue. Two lines of state ("Heavy residue - 82% · compaction moderate", "Failed stand - replant blocked") and one verb `Reset the field`. It never opens more than the planner.
- **Tillage Planner sheet**: field header with crop, stage, acres, tillage policy badge, residue, compaction, moisture and trafficability; implement row naming the chisel plow with hp and width; depth control with a recommended band shaded and a marker for the compaction layer; passes stepper 1-3; the wet/frozen/no-till verdict attached to the same block as the numbers, not discovered on submit.
- **Before/after soil strip**: two small stacked bars - residue on top, compaction layers below - forecast on change and settled after the pass, with a text summary for screen readers ("residue 82% → 54%, compaction moderate → light").
- **Deal block before Till**: acres, hours, litres, dollars, residue delta, compaction delta, seedbed quality word, and a line for the depth-gauge calibration state. One `Till` button; the preview is above it.
- **No-till refusal card**: "This field is managed no-till. Chisel plowing would break the rotation." with two real exits: `Plant directly` and `Change the tillage policy`. It is a card, not an error toast.
- **Wet or frozen card**: "Soil is too wet - plowing now smears and compacts" with the next-window estimate and a `Wait` note; the field keeps its draft.
- **Receipt stage in the sheet**: seal, settled depth, passes, acres, fuel, hours, cost, new residue and compaction readings, and `Another pass` / `Go plant`.
- **Field soil panel**: compact per-field panel with tillage policy, last pass (day, depth, passes, implement), residue and compaction trend, and the failed-stand state.
- **Tillage log**: per field, newest first: day, implement, depth, passes, acres, fuel, cost, outcome and any refusal. It is a records-desk style table, not a new page.
- Primary flow: field card -> Reset -> planner -> depth/passes -> preview -> Till -> receipt -> field soil panel -> plant.

## Data and server needs

- Publish per-field residue, compaction, deep compaction, seedbed quality, tillage policy and failed-stand state in `TurnContext.fields` so the planner and soil panel never reconstruct them.
- Project the compaction layer depth (or mark "not surveyed") so the depth slider can align to it.
- Add a typed till preview payload: seedbed quality, residue delta, compaction delta, fuel, hours, cost, wet/frozen verdict, no-till verdict and the calibration state.
- Return the tillage refusal as structured data (code, policy, reason, alternative, next window) in the dry run, not only on submit.
- Expose `depthCm`, `passes`, `deepDepthCm` and `shankSpacingCm` as first-class inputs of the `till` action, with engine bounds and defaults.
- Give field picker rows a disabled reason ("no-till", "too wet", "frozen", "no compaction survey").
- Project a tillage history slice (field, day, implement, depth, passes, acres, fuel, cost, outcome) for the log.

## Accessibility

- Depth and passes are arrow-key operable with visible values; the recommended band is text plus a shaded region, not colour alone.
- Residue/compaction meters carry a text value and a pattern, and the before/after strip has a text alternative.
- The preview precedes the Till button in DOM order; the refusal card's exits are real buttons with matching names.
- Reduced motion removes the soil-strip animation and leaves the final numbers and words.
- Units are always shown (ac, cm, h, L, hp, m); money uses separators.
- At 360 px the depth control, pass stepper and preview rows stack without horizontal overflow; every control is a 44 px target; axe is clean with the planner open.

## Player mental model and learnability

- **Prerequisites:** the student has harvested or lost a stand and knows a field can carry residue and compaction.
- **Likely misconception:** plowing is always good and deeper is always better. The no-till refusal, the wet-soil smear and the shallow-pass small relief each contradict that, so the planner must state them on the same screen as the depth control.
- **First success:** run the guided recommended-depth pass on a residue-heavy field and watch the residue and compaction readings move.
- **Teaching order:** when to reset a field -> depth and passes -> no-till respect -> moisture gates -> service and lay-up.
- **Safe practice:** a refused pass does not double-till or double-charge, and the before/after strip forecasts before committing.

## Usability risks

- **Plowing a no-till field** - prevention: the policy badge and refusal card explain "chisel plowing would break the rotation"; recovery: plant directly or change the policy elsewhere.
- **Plowing wet or frozen ground** - prevention: the refusal names smearing and compaction plus the next window; recovery: wait for the window shown.
- **Expecting deep-pass relief from a shallow pass** - prevention: the preview shows the smaller relief at shallow depth and the layer marker sits below the chosen depth; recovery: the recommended band reaches the layer.
- **Treating fuel and cost as guesses** - prevention: the preview shows litres, hours and dollars from the same dry run that settles; recovery: the log records the actual post.
- **A field greyed out with no reason** - prevention: the row keeps "no-till", "too wet" or "frozen" as text; recovery: the row links to the alternative.

## Emotional experience and pacing

- **Before:** resolve - the field is messy and you are the one who resets it.
- **During:** weighty, deliberate work with the depth decision front and centre.
- **After:** satisfaction as the field reads clean and replant becomes legal; a refusal should feel like protection, not scolding.
- **Peak and ending:** the before/after strip flipping is the peak; the updated residue/compaction reading is the ending. Remove the guilt of having plowed when it was the wrong move.

## Juice and feedback moments

- **Pass settles** (level 2): the soil strip animates from forecast to settled and residue chunks fade from the top bar; reduced motion: final strip; sound: engine load, opt-in.
- **Failed stand cleared** (level 2): the replant-blocked chip disappears and the stand card updates; reduced motion: instant; sound: none.
- **No-till refusal** (level 1): the card states the rotation reason and the alternative; reduced motion: same; sound: none.
- **Wet-ground warning** (level 1): the moisture badge turns amber with the wait text; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between a shallow tillage pass and a deep compaction fix?
- Is 150 hp a fair gate for a 12 ft chisel plow in the tractor lineup the shop offers?
- Should the game ever reward not plowing, and how would it show that without shaming the pass?

## Acceptance criteria

- [ ] A student can plow a field and see the soil change without reading JSON or a tool name.
- [ ] A no-till field is refused with a reason and an alternative.
- [ ] Wet or frozen ground is refused before the order is placed.
- [ ] Depth and pass count visibly change the preview and the result.
- [ ] A cleared failed stand permits replanting and the stand card says so.
- [ ] Fuel, hours, condition and cash each change exactly once per pass.
- [ ] The tillage log is inspectable and persists across the season.
- [ ] Retrying a rejected pass does not double-charge or double-till.
- [ ] No raw tool name, JSON or id appears on the tillage surface; field, tractor and operator are pickers with human labels.
- [ ] Depth and passes are bounded controls with units and defaults, and every preview number carries its unit.
- [ ] A disabled field keeps its reason on the row instead of silently disappearing.
- [ ] The deal is visible before Till, and the receipt keeps settled acres, fuel, cost and the new residue/compaction readings.
- [ ] At 360 px the planner has no horizontal overflow with 44 px targets, axe is clean, and a test names the retry guard (one fuel post, one soil change).

## Core dependencies (out of scope)

- The exact residue-incorporation, compaction-relief and seedbed math, fuel burn and crop-yield response are engine-owned.
- Tractor horsepower requirement and working width come from the catalog.
- Depth calibration exists only if the engine consumes it; otherwise show depth as a setting with its modelled effect and no calibration promise.
- Repair quotes, downtime and auction economics are engine numbers.
