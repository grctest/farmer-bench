# Weather compounding and seasonal legacy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - field-level weather exposure, a labelled forecast band and frost/winterisation reads exist, but Guided Farm has no weather strip with a forecast band, no work-window planner, no compound timeline, no storm card and no herd climate card.

## What the prompt asks for

- Forecast is advisory: the band and its confidence are shown, and the forecast never changes the farm by itself.
- Compound steps land on weakened state: heat then flood, wind then hail, drought then frost, each showing the prior damage it builds on.
- Field-level truth: soil water, trafficability, ponding, hail swath and frost exposure per field, not averaged away.
- Windows are real: a work window closes visibly and a missed window keeps its consequence.
- Repairs are records: a tile blowout or burst pipe posts one repair and the pond remains until it is done.
- Livestock feel the bands: heat and cold stress change intake, water and health until the sale gate.
- Legacy is labelled: pest pressure, rotation inoculum and perennial yield history carry to later years.
- Surfaces: Weather strip, Field card, Storm card, livestock climate card, Work window planner, Journal alerts.
- Feedback: band/cost/missed-window before commitment; settled weather after; never hide a missed window, compound loss, ponded field, repair record or carried pressure; bands always marked as projections with confidence; duplicate and unavailable-number honesty.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weather strip with band and confidence | partial | partial | no | HUD prints one line of high/low/rain/season (`farm-summary.tsx:83`, `view-model.ts:267`); the 7-day grid with band lives only in the Manual `WeatherCard` (`weather-card.tsx:71`) |
| Forecast never mutates the farm | partial | partial | no | Bands are labelled on the field stand card ("Forecast (estimate · label)", `field-stand-card.tsx:144`); the HUD line has no label |
| Compound timeline with prior damage | no | no | no | No surface lists compound steps; `climate` regime exists in the engine (`observe.ts:2615`) but is not projected |
| Per-field soil water, ponding, trafficability | partial | no | no | `agronomyHints` shows rain 24h/48h, ponding and trafficability reason (`field-desk.tsx:172`) |
| Hail swath and frost exposure per field | no | no | no | Hail exists only as an insurance cause (`insurance-plan.ts:48`); no swath map or field exposure |
| Work window closes visibly | no | partial | no | `WeatherCard` shows spray/harvest/outdoor status in Manual only (`weather-card.tsx:136`); no planner in Guided Farm |
| Tile/pipe repair posts once | partial | no | no | Water desk lists drainage assets with failed/due state (`water-desk.tsx:1145`); no repair record or pond linkage |
| Herd heat and cold bands | no | no | no | No climate card; `suggestions.ts:245` mentions heat stress only when an alert says so |
| Legacy labelled as carried | partial | no | no | Field history shows seasons and yields (`protocol.ts:1061`); pest and perennial carry are not labelled by year |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- Guided Farm has no Weather strip. `Hud` (`farm-summary.tsx:83`) prints a single text line, and the full `WeatherCard` (`weather-card.tsx:71`) is used only on the Manual `/play` surface; the game screen imports `Hud`, not the weather card.
- The 7-day outlook is derived client-side from the run seed (`observation.ts:1118`, `observation.ts:1123`) and displayed as plain numbers with no "projection" label or confidence, except on the field stand card.
- `context.weather.today` is typed `unknown` (`protocol.ts:1164`), so every consumer re-parses it ad hoc (`view-model.ts:252`) and fields drift.
- No work-window planner exists in Guided Farm. The engine publishes `workWindow` for spray, harvest and outdoor plus per-field trafficability (`observe.ts:2572`, `observe.ts:2595`), and only the Manual weather card reads it.
- No compound timeline, no storm card and no forecast-versus-fact strip. The `climate` regime and extreme pack (`observe.ts:2615`) never reach the UI, and no surface shows "hail landed on already-lodged wheat".
- Hail swath is not shown anywhere; frost exposure is a badge on the perennial desk (`perennial-desk.tsx:253`) and a forecast line in the irrigation wizard (`irrigation-pass-wizard.tsx:158`), not a per-field map.
- No herd climate card: heat index, windchill, intake, water freeze, bedding and health effect are absent from `animals-desk.tsx`; heat stress appears only as a derived suggestion from alert text (`suggestions.ts:245`).
- There is no tile repair action in the catalog (`action-catalog.ts` has no drain or tile entry), so a failed drainage asset has no in-game verb even though the water desk shows it.
- No probe carried legacy: field history lists seasons, but pest pressure, inoculum and perennial yield history are not marked "from year N" or linked to their cause.
- The `WeatherView.days` grid has no per-day work suitability, no smoke, lightning or confidence, although the engine weather block has smoke, lightning and anchors (`observe.ts:2570`).

## Proposed UX

- **Weather strip (HUD, always visible):** today's icon, high/low with units, rain mm, and a one-word band ("wet streak", "dry streak") with a confidence chip. A second row shows three work-window pills - Spray, Harvest, Outdoor - in green/amber/red with a word, not colour alone. Clicking opens the seven-day table.
- **Seven-day table (drawer):** day, icon, temperature range as a band, rain band, wind, and work suitability per operation. A footnote: "Outlook is a projection from the season's weather pattern; it does not change the farm."
- **Compound timeline (Field card):** when a campaign is active, a vertical list of steps: date, event, the field damage it landed on, the loss it added and the total. Each step links to the field history entry. A final line names the window that closed.
- **Storm card:** hail swath as a small field-overlay sketch with affected field ids and estimated loss; frost exposure as the lowest overnight band per field; ponding as depth with the drainage asset state.
- **Work window planner:** operation, field, open and close times, and the reason a window is unsuitable ("not trafficable: 18 mm in 24 h"). A planned window reserves the operation in the plan tray.
- **Herd climate card (Animals desk):** heat index or windchill band, intake, water freeze, bedding, health effect and the protective action (bedding, water, shade, ventilation).
- **Tile and pipe card:** ponding depth, burst state, repair cost and duration, and a one-time repair record; the pond stays until the repair completes.
- **Legacy row (field and block cards):** "Pest pressure 0.42 (carried from Y2)" and "Block age 6 yr, yield history 5 seasons" with the source record.
- **Primary flow:** notice a band or a warning -> open the field or herd -> see the exposure and the window -> choose a work window, drainage, herd protection or replant -> confirm cost and risk -> see the settled weather against the forecast -> review what the season left.
- **Empty state:** "No weather events yet. The strip fills as the first day settles."

## Data and server needs

- Type `WeatherView.today` (`protocol.ts:1164`) as the engine weather block: temperature, rain, wind, humidity, solar, smoke, lightning, work windows, forecast band, per-field trafficability and the heat-dome state (`observe.ts:2556`).
- Project the `climate` regime and extreme pack (`observe.ts:2615`) into a `climate` block so compound campaigns have a name and an end date.
- Add a compound timeline projection: step day, event id, prior damage ids, added loss, affected field ids and the closed window.
- Add hail swath geometry (field ids with affected acres and loss estimate) and per-field frost exposure from the engine, not a UI guess.
- Add a herd climate projection: THI or windchill band, intake delta, water state, bedding age, health effect and protective tool.
- Add tile/pipe assets with burst state, repair cost, duration, one-time record id and pond linkage.
- Add per-field legacy fields (pest pressure with source year, rotation inoculum, block yield history) to the field history projection (`protocol.ts:1061`).
- Add forecast-versus-fact pairs (forecast band shown, weather settled) so the strip can be honest after the fact.
- Keep `redactSeeds` (`observation.ts:69`); the seed key stays hidden while bands and settled values remain.

## Accessibility

- Keyboard path: Weather strip -> field or herd -> action -> confirm; the seven-day table is arrow-key navigable and Escape returns focus to the strip.
- Bands, warnings and damage are text plus icon; wind and hail never rely on colour or animation.
- Units: mm, km/h, °C, bu, kg, dollars and days, all tabular.
- Reduced motion: the weather animation layer is off; a field change is a number and a sentence; the band updates in place.
- Plain words for trafficable, swath, inoculum, GDD and windchill with first-use glossary tooltips (`glossary.ts:42`, `glossary.ts:71`).

## Player mental model and learnability

- **Prerequisites:** weather affects crops, soil and animals, and a forecast is uncertain.
- **Likely misconception:** "Rain is the same as soil water, and the forecast is the weather." The field card must separate rainfall from the moisture profile, and the band must be labelled a projection.
- **First success:** catching one work window before a storm and seeing the field spared.
- **Teaching order:** today's weather -> forecast band -> work window -> frost and hail -> ponding and tile -> compound steps -> herd heat and cold -> pest and perennial legacy.
- **Safe practice:** practice mode with the forecast band always shown and a low-stakes replant.

## Usability risks

- **The point forecast is read as certainty** - prevention: always show the band, the confidence and the forecast-versus-fact strip; recovery: the seven-day table with each day's band.
- **A loss is blamed on the wrong cause** - prevention: the journal names the weather event and the affected field; recovery: the field history shows each event and its magnitude.
- **A warning arrives after the point of no return** - prevention: warnings count as active only while an action still exists; recovery: the enabling action stays on the card.
- **Trust risk: the compound loss looks arbitrary** - prevention: the timeline shows each step and its prior damage; recovery: the field record itemizes the loss by event.

## Emotional experience and pacing

- **Before:** calm attention to a forecast, with the next window visible.
- **During:** tension as the window narrows and the numbers move.
- **After:** relief or weight depending on the outcome - both honest.
- **Peak and ending:** the peak is the confirmed field result right after a weather pivot; the ending is the legacy card at the next season's start. Remove blame for weather the player could not control.

## Juice and feedback moments

- **Forecast band shifts** (level 1): the band slides with one eased move and tabular numbers; reduced motion: static band and final numbers; sound: none.
- **Field outcome posts** (level 2): the field card settles on the new moisture or stand value; reduced motion: a short text highlight; sound: a soft rain or wind bed, opt-in.
- **Severe warning** (level 2): a calm amber card with the cause and the enabling action; reduced motion: static card with icon and text; sound: one low note, opt-in.
- **Compound storm** (level 3, milestone): the second step lands with the accumulated loss shown; reduced motion: final timeline; sound: a distant rumble, opt-in.

## Open questions

- Which forecast horizon is short enough to act on but long enough to plan - three days, seven, or a band per operation?
- Should compound disasters be staggered or simultaneous for teachability?
- Is the swath map or the field card the better teacher of local weather?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forecast is always labelled as a projection and never mutates the farm.
- [ ] A second compound step lands on the prior damage without a reset.
- [ ] Hail, frost and ponding are shown per field, not as a farm average.
- [ ] Tile and pipe repairs post once and keep their record; the pond remains until the repair.
- [ ] The frost harvest gate agrees between the field and weather paths.
- [ ] Soil, water, pest and perennial legacy persist into the next crop year and are labelled by source year.
- [ ] A work window that closes is shown as missed with its consequence, not silently dropped.

## Core dependencies (out of scope)

- Weather generation, climate regimes and the daily seed key are engine truth.
- Soil water, runoff, compaction, pest and perennial models are engine calibration; the UI displays them.
- Hail swaths, frost gates and work-window gates are engine rules; the UI shows their state.
- Forecast confidence and interval coverage are engine outputs; the UI never converts them into certainty.
- Compound campaign sequencing and extreme-pack definitions are engine rules; the timeline only reports them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - Guided Farm has no Weather strip. `Hud` (`farm-summary.tsx:83`) prints a single text line, and the full `WeatherCard` (`weather-card.tsx:71`) is used only on the Manual `/play` surface; the game screen imports `Hud`, not the weather card.
  - The 7-day outlook is derived client-side from the run seed (`observation.ts:1118`, `observation.ts:1123`) and displayed as plain numbers with no "projection" label or confidence, except on the field stand card.
  - `context.weather.today` is typed `unknown` (`protocol.ts:1164`), so every consumer re-parses it ad hoc (`view-model.ts:252`) and fields drift.
  - No work-window planner exists in Guided Farm. The engine publishes `workWindow` for spray, harvest and outdoor plus per-field trafficability (`observe.ts:2572`, `observe.ts:2595`), and only the Manual weather card reads it.
  - No compound timeline, no storm card and no forecast-versus-fact strip. The `climate` regime and extreme pack (`observe.ts:2615`) never reach the UI, and no surface shows "hail landed on already-lodged wheat".
  - Hail swath is not shown anywhere; frost exposure is a badge on the perennial desk (`perennial-desk.tsx:253`) and a forecast line in the irrigation wizard (`irrigation-pass-wizard.tsx:158`), not a per-field map.
  - No herd climate card: heat index, windchill, intake, water freeze, bedding and health effect are absent from `animals-desk.tsx`; heat stress appears only as a derived suggestion from alert text (`suggestions.ts:245`).
  - There is no tile repair action in the catalog (`action-catalog.ts` has no drain or tile entry), so a failed drainage asset has no in-game verb even though the water desk shows it.
  - No probe carried legacy: field history lists seasons, but pest pressure, inoculum and perennial yield history are not marked "from year N" or linked to their cause.
  - The `WeatherView.days` grid has no per-day work suitability, no smoke, lightning or confidence, although the engine weather block has smoke, lightning and anchors (`observe.ts:2570`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
