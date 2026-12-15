# Field cultivator (15 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-18-field-cultivator-15ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine computes a real seedbed quality from depth and passes and feeds it into planting establishment, but the dashboard never shows it: the cultivator shares the generic `till` form with the plow and subsoiler, so the player cannot see the seedbed score, the weed trade-off or whether the field is ready to plant.

## What the prompt asks for

- Make seedbed preparation visible: after the pass the field reads "Seedbed: good" instead of a vague counter.
- Teach weed-flush timing: cultivate, let weeds germinate, then plant - or lose the advantage.
- Make depth and timing choices matter with honest previews.
- Respect no-till fields and wet/frozen ground.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Trace every pass to field history and the next planting.
- Guided Farm: a "Prepare seedbed" card before planting, a Cultivation Planner with depth and timing, a weed-flush tip card and a no-till refusal card.
- Manual: the cultivator in the roster, a `till` form with field, depth, passes, tractor and operator, repair and lay-up forms, and a field soil/weed panel.
- AI cockpit: a cultivation job view with field, depth, acres, fuel, seedbed and weed result, and the planting consequence.
- Failure recovery: underpowered tractor, no-till, wet/frozen, missing operator, grounded cultivator, and a retry with no double fuel or duplicate weed change.
- Accessibility: arrow-key sliders, preview before the primary action, seedbed words plus meter, reduced motion, units, 360 px stacking and names that match visible content.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cultivator as a distinct machine | partial | partial | no | Catalog row: 150 hp, 4.6 m, $12,000 new (`equipment.json:331-356`); dealer list and buy buttons (`shop-dialog.tsx:245-311,400-423`) |
| Seedbed quality shown to the player | no | no | no | Engine computes `seedbedQuality` from `tillPassQuality(depth, passes)` and stamps `seedbedPrepared` at depth >= 10 cm (`crop-operations.ts:1573-1585,1860-1902`); no UI reads it |
| Seedbed affects the next planting | partial | partial | no | Establishment uses `seedbedPrepared`/`seedbedQuality` (`crop-interventions.ts:62-120`); the planting form only hints "the field needs a seedbed" (`action-fields.ts:1112`; `hints.ts:5-6`) |
| Depth and passes preview | partial | partial | no | `till` action carries `depthCm` and `passes` (`action-catalog.ts:165-175`); bounds validated 0-20 cm and 1-3 (`registry-work-orders.ts:546-581`); dry-run preview exists but no seedbed line (`action-dialog.tsx:427-530`) |
| Weed effect of cultivation | partial | partial | no | Engine lowers the weed seedbank by `tillWeedMultiplier` (`crop-operations.ts:1874-1878`); weed pressure is read in the pest planner and field record (`field-pass-planner.tsx:120-180`; `pest-plan.ts:1542`) |
| Weed-flush interval as a modelled number | no | no | no | No germination-interval model exists in the engine; only a teaching card could be honest if labelled as guidance |
| No-till refusal with alternative | no | partial | no | Engine returns `TILLAGE_SYSTEM_CONFLICT` (`registry-work-orders.ts:531-545`); policy table (`tillage-policy.ts:74-110`); banner shows policy after the fact (`outcome-banner.tsx:487-511`) |
| Wet/frozen refusal | partial | partial | no | Trafficability on the environment board (`field-desk.tsx:1204-1317`); frozen and moisture warnings in machine/pest contexts (`machine-dossier.ts:1253-1350`); not pre-checked in the form |
| Cultivator wear, service, repair, lay-up | partial | partial | no | Dossier, calibration (depth gauge), repair quote, resume, service marker and auction in the machinery desk (`equipment-desk.tsx:560-760,1662-1830`; `machine-dossier.ts:442-443,795-873`) |
| Cultivation log per field | no | no | no | Work orders listed generically (`work-orders-desk.tsx:240-360`); no cultivation history |
| Retry without double charge | no | partial | no | Engine settles once per order; the plan tray shows staged entries but no retry state (`plan-tray.tsx:22-127`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The seedbed score is invisible. The engine gates planting quality on it (`crop-interventions.ts:112-116`) but no projection exposes it, so the player plants into a rough seedbed with no warning and sees only a vague stand result later.
- The cultivator has no identity in the form. `till` is one definition (`action-catalog.ts:165-175`) shared by the plow, cultivator and subsoiler; the depth range, the goal and the recommended band never change with the implement.
- Depth and passes are plain numbers with schema bounds (`action-catalog.ts:2232-2253`); there is no recommended band, no "this depth reaches the layer" marker and no seedbed delta in the preview.
- Weed timing is taught nowhere. The engine reduces the seedbank (`crop-operations.ts:1874-1878`), the pest planner reads weed pressure (`field-pass-planner.tsx:120-180`), but no surface connects a cultivation pass to the next planting or explains a germination interval. Because the interval is not modelled, the UI must not invent a countdown.
- No reason on a disabled field: field options are plain id/label rows (`entity-options.ts:141-157,175-180`) while no-till and wet fields are only refused on submit (`registry-work-orders.ts:531-545`).
- The planting readiness card does not reflect a prepared seedbed. The plant hint is generic (`action-fields.ts:1112`; `hints.ts:5-6`) and no chip says "seedbed good - ready to plant".
- The machinery desk is a deep single page (`equipment-desk.tsx:560-760,1662-1830`); the one calibration line that matters for depth (`machine-dossier.ts:442-443`) is buried far from the depth control.
- No cultivation log and no field soil/weed panel; the field desk shows water and microclimate (`field-desk.tsx:1204-1317`) and the stand card shows emergence (`field-stand-card.tsx:397-560`), not the seedbed.

## Proposed UX

- **Prepare seedbed card (Guided Farm, field-scoped)**: appears when a field is fallow or about to be planted and its seedbed is rough. Shows "Seedbed: rough · planting in 3 days" with one verb `Prepare seedbed`.
- **Cultivation Planner sheet**: field header with crop, stage, acres, tillage policy, seedbed word, moisture, trafficability and weed pressure; cultivator row with hp and width; depth control with a recommended band; passes stepper 1-2; a seedbed scale (rough / fair / good / excellent) with a one-line explanation, shown as forecast and settled.
- **Weed-flush card**: "Disturbance starts a flush. Weeds emerge in about N days; planting after that gets the benefit." N is labelled an estimate from published guidance, with a `Schedule planting` shortcut that only sets a reminder - never a fake engine timer.
- **Order warning**: when a planting is planned immediately after cultivation, the card shows "Weeds will compete - plant after the flush or expect pressure", with the two-step queue option "cultivate then plant".
- **Deal block before Cultivate**: acres, hours, litres, dollars, seedbed delta, flush note, weed-pressure note and the wet/frozen/no-till verdict in the same block.
- **No-till refusal card**: "This field is managed no-till" plus `Plant directly` and `Change tillage policy`.
- **Receipt stage**: seal, settled acres, fuel, hours, cost, the new seedbed reading, the flush note and `Schedule planting` / `Done`.
- **Planting readiness chip** on the plant form and field card: "Seedbed good · ready" or "Seedbed rough · cultivate first", derived from the published seedbed fields.
- **Cultivator asset section**: condition ring, hours, service due, attached tractor with hp check, depth-gauge calibration chip and its consequence, repair and lay-up entries - grouped under the cultivator, not spread across the whole machinery page.
- **Cultivation log**: per field and season, with day, depth, passes, acres, fuel, seedbed before/after and the next planting.
- Primary flow: field card -> Prepare seedbed -> depth/passes -> preview -> Cultivate -> receipt -> schedule planting -> plant on a ready seedbed.

## Data and server needs

- Project `seedbedPrepared`, `seedbedQuality` and the seedbed day into `TurnContext.fields` so the planner, plant form and field card read one number.
- Publish weed seedbank or weed pressure per field (already partly present as `weedPressure`, `pest-plan.ts:1542`) with its basis, so the weed row is honest.
- Add a typed till preview payload: seedbed delta, residue delta, weed note, fuel, hours, cost, and the wet/frozen/no-till verdicts.
- Return `TILLAGE_SYSTEM_CONFLICT` and moisture refusals as structured dry-run data with the alternative and next window.
- Expose `depthCm` and `passes` as first-class inputs with engine bounds, recommended band and defaults per implement.
- Disable field rows with a reason instead of accepting and rejecting.
- Project a cultivation history slice for the log and the field soil panel.
- No flush-interval field until the engine models germination; the UI shows guidance text only.

## Accessibility

- Depth and passes are arrow-key operable with visible values; the recommended band is a labelled region, not colour alone.
- The seedbed scale is words plus a meter, announced as "Seedbed: good", never a bare score.
- The preview is before the Cultivate button in DOM order; refusal cards keep real exit buttons.
- Reduced motion removes field-map smoothing animation; text and numbers carry the result.
- Units shown (ac, cm, h, L, hp, m); money with separators.
- At 360 px the seedbed meter, depth control and preview lines stack without horizontal overflow; targets are 44 px; axe is clean with the planner open.

## Player mental model and learnability

- **Prerequisites:** the student has a field about to be planted and knows a rough surface is hard on seed.
- **Likely misconception:** cultivating right before planting is as good as cultivating a week earlier. The weed flush needs a germination interval, so the planner must explain the trade-off in one line and never fake a timer.
- **First success:** cultivate a rough field, read "Seedbed: good", and watch the planting card turn "Ready".
- **Teaching order:** seedbed quality -> depth and passes -> the weed-flush idea -> no-till respect -> wear and service.
- **Safe practice:** a refused pass does not double-till or double-charge, and the preview forecasts seedbed and weed effects before committing.

## Usability risks

- **Planting immediately after cultivating** - prevention: the order warning with a two-step queue option; recovery: the flush card offers `Schedule planting`.
- **Cultivating a no-till field** - prevention: the policy badge and refusal card with an alternative; recovery: the alternative is a button in the card.
- **Cultivating wet or frozen ground** - prevention: refusal with the next window; recovery: wait and reopen the same draft.
- **Assuming a shallow pass is enough** - prevention: the preview shows a smaller seedbed gain at shallow depth; recovery: the recommended band is marked on the depth control.
- **Treating the flush interval as settled** - prevention: "about N days" is labelled an estimate with its source; recovery: the field card shows actual weed emergence when it happens.
- **A missing weed reading read as clean** - prevention: an unsurveyed field says "not surveyed"; recovery: survey first.

## Emotional experience and pacing

- **Before:** anticipation of planting with a nagging "is this field ready?".
- **During:** quiet, methodical work; the depth decision is the only tension.
- **After:** the calm confidence of a prepared seedbed.
- **Peak and ending:** the seedbed meter reaching "good" is the peak; the planting card turning "Ready" is the ending. Remove the doubt of a vague readiness counter.

## Juice and feedback moments

- **Seedbed improves** (level 2): the meter steps up with a one-line explanation; reduced motion: text update; sound: none.
- **Flush note appears** (level 1): the note joins the field card with its estimate label; reduced motion: static; sound: none.
- **Cultivation pass settles** (level 2): the field surface smooths on the map; reduced motion: instant; sound: engine, opt-in.
- **No-till refusal** (level 1): the card states the policy and the alternative; reduced motion: same; sound: none.

## Open questions

- Do students use the flush idea, or should the game pair the plant step by default?
- Is rough / fair / good / excellent the right granularity for seedbed quality?
- How often should a second shallow pass be worth it?

## Acceptance criteria

- [ ] A student can cultivate a field and see the seedbed and weed note change without reading JSON or a tool name.
- [ ] A no-till field is refused with a reason and an alternative.
- [ ] Wet or frozen ground is refused before the order.
- [ ] Depth and pass count visibly change the preview and the result.
- [ ] The planting card reflects the prepared seedbed.
- [ ] Fuel, hours, condition and cash each change exactly once per pass.
- [ ] The cultivation log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-till.
- [ ] No raw tool name, JSON or id appears; the seedbed meter reads words, not a bare score.
- [ ] The seedbed delta is labelled an estimate and the flush interval shows a range, not a fake-precise number.
- [ ] An unsurveyed field shows "not surveyed", never implied zero weed pressure.
- [ ] The deal is visible before Cultivate, and the receipt keeps the settled result with a `Schedule planting` next step.
- [ ] At 360 px the planner has no horizontal overflow, axe is clean, and a test names the order warning when cultivation is planned immediately before planting.

## Core dependencies (out of scope)

- The exact seedbed-quality, weed-flush, residue and yield math, fuel burn and crop response are engine-owned.
- A germination/flush interval needs an engine model before the UI may show a countdown.
- Tractor horsepower requirement and working width come from the catalog.
- Depth calibration exists only if the engine consumes it; do not show a dead calibration control.
- Repair quotes, downtime and auction economics are engine numbers.
