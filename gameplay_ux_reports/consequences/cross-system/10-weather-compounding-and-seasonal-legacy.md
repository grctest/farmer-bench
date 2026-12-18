# Weather compounding and seasonal legacy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Weather strip now carries the climate regime, run state with wet/dry streaks, heat-dome arming and hot streak, heat-spike probability, smoke, lightning and today's work-window verdicts with plain cause words; the field board is per field with soil water, recorded-versus-modelled ponding, drainage retention and a trafficability reason; the Animals desk shows THI, wind chill, heat/cold danger and bedding; disaster events carry a compound factor and campaign id; and water now offers a repair on blocked assets. But there is no compound timeline of prior damage and added loss, no forecast-versus-fact strip, no hail swath or frost exposure per field, no work-window planner for future days, no season-start legacy card, and the irrigation wizard still defaults to 12 mm rather than the field deficit. Two weather projections that would close part of this - per-field outlooks and forecast calibration - are served and never rendered.

## Since the last report

The previous Playwright pass (2026-12-16) is not re-run this time: the user's compute constraint allows static reading only. Each prior finding is classified from the current source; live-only checks are marked.

- **Partly fixed - forecast advisory and labelled.** The strip now shows regime, run band with streaks, p(wet tomorrow), heat-dome arming with streak and trigger, spike probability and uplift, smoke, lightning and work-window causes (`weather-strip.tsx:84-152`); each day row carries an explicit `basis` of settled, engine-band or seeded outlook (`protocol.ts:3685-3707`). The band is still drawn for `tMinC` only (`weather-strip.tsx:54-58`) even though `tMaxC` and `precipMm` bands exist on the view (`protocol.ts:3702-3706`).
- **Remains - the strip disappears instead of teaching.** `WeatherStrip` still returns `null` when the weather view is absent (`weather-strip.tsx:82`), so the region can be hidden, exactly as the previous run observed; there is no "the strip fills as the first day settles" state.
- **Partly fixed - compound steps land on weakened state.** `DisasterEventView` now carries `compoundFactor` and `campaignId` (`protocol.ts:2449-2465`), and the event card prints "compound ×N · campaign ..." in its hint (`disaster-desk.tsx:86`). There is still no step-by-step timeline showing the prior damage a second event landed on and the loss it added.
- **Partly fixed - field-level truth.** The field board is per field with soil water, recorded or modelled ponding, drainage retention with its basis, and trafficability with a reason (`field-desk.tsx:1192-1305`, `:1258-1268`, `:1295-1298`). Field records also publish `weatherOutlook` with settled values beside the engine forecast band (`protocol.ts:2636-2656`), drawn at `field-stand-card.tsx:109-131`, `:226`. Frost exposure and hail swath are still absent, and a missing value is not labelled "not forecast".
- **Remains - windows are real.** The crop-year strip is display-only (`work-window-strip.tsx:15-70`, `work-window.ts:58-133`), and the weather work windows are today-only chips with an explicit "Today only - the engine publishes no future-day verdict" (`weather-strip.tsx:154-170`).
- **Partly fixed - repairs are records.** A blocked asset in the water desk's watch list now offers "Repair {kind}" bound to the enabling tool, or says repair is unavailable this phase (`water-desk.tsx:1989-2032`); the winterisation card has a checklist, burst estimate and repair window (`:1160-1275`). The tile table itself still has no repair action (`:1808-1901`) and no once-only statement.
- **Partly fixed - livestock feel the bands.** `HerdView` publishes THI, heat and cold danger, bedding state and wind chill (`protocol.ts:3935-3966`), and the Grazing panel shows THI with a band tone, wind chill, heat threshold, heat/cold danger, drought forage factor and forage cover (`animals-desk.tsx:1763-1819`). Intake, water freeze, the health effect and a protect action are still missing; the board only shows "Heat danger"/"Bedding stale" chips (`farm-board.tsx:200-201`).
- **Partly fixed - legacy labelled.** The weed screen shows persisted seedbank -> projection with its forecast label, carryover and resistance (`pest-desk.tsx:1268-1300`), resistance history (`:1134-1142`) and the vintage timeline (`perennial-desk.tsx:401-425`). There is still no season-start legacy card.
- **Remains - work-window planner with day states.** Trafficability is shown per field on the board (`field-desk.tsx:1222-1230`), but no planner has operation and day pickers or a forecast band beside settled soil state.
- **Remains - irrigation bounded by right and deficit.** The wizard defaults to 12 mm and the slider and number input are bounded 0-100 (`irrigation-pass-wizard.tsx:123`, `:611-633`), while the water planner already publishes soil water against field capacity (`water-desk.tsx:1432-1500`).
- **Remains - no forecast-versus-fact strip.** A settled day loses the band that was shown; the 7-day rows start at today (`observation.ts:5749-5810`), so no resolved day keeps its old forecast.
- **Partly fixed - no campaign state.** Today's chips now include run band, heat dome and spike (`weather-strip.tsx:84-152`) and disaster events carry a campaign id (`protocol.ts:2457-2458`), but there is no multi-day campaign timeline.
- **Remains - the previous weather-strip/axe findings.** Not re-run this pass. The `[aria-label="Weather strip"]` element is rendered at `weather-strip.tsx:104`; why it was hidden in that run is not verifiable statically. The irrigation depth field is labelled on the number input (`irrigation-pass-wizard.tsx:626`); whether the Review dialog exposes it under that name is not verified this pass.
- **Newly found - the per-field outlook projection is unrendered.** `WeatherDeskView.fieldOutlooks` is typed (`protocol.ts:2682-2691`) and built from field records (`observation.ts:5385`), but no component reads it; the field stand card instead reads `field['weatherOutlook']` directly (`field-stand-card.tsx:226`).
- **Newly found - forecast calibration is served and hidden.** `ForecastCalibrationView` (basis, settlement input, subjects, count, resolved count, spread, enabling tool) is typed at `protocol.ts:3265-3289`, projected at `observation.ts:3596-3616`, `:5368`, and rendered nowhere in `src/_astro/src`. That is the closest existing data to a forecast-versus-fact lesson.

## What the prompt asks for

- Forecast is advisory: the band and its confidence are shown, and the forecast never changes the farm by itself.
- Compound steps land on weakened state: heat then flood, wind then hail, drought then frost - each step shows the prior damage it builds on.
- Field-level truth: soil water, trafficability, ponding, hail swath and frost exposure per field, not averaged away.
- Windows are real: a work window closes visibly, and a missed window keeps its consequence.
- Repairs are records: a tile blowout or burst pipe posts one repair, and the pond or field remains until it is done.
- Livestock feel the bands: heat and cold stress change intake, water and health until they reach the sale gate.
- Legacy is labelled: pest pressure, rotation inoculum and perennial yield history carry to later years.
- Screens: Weather strip, Field card, Storm card, livestock climate card, Work window planner, Journal alerts, teaching empty state.
- Feedback: the band, cost and missed-window consequence before commit; settled weather and the field change after; never hide a missed window, compound loss, ponded field, repair record or carried pest pressure; bands always marked as projections.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forecast advisory and labelled | partial | partial | no | regime, run band, heat dome, spike, smoke, lightning (`weather-strip.tsx:84-152`); per-day basis (`protocol.ts:3685-3707`); tMin band only (`weather-strip.tsx:54-58`) |
| Compound steps land on weakened state | partial | partial | no | compound factor and campaign id (`protocol.ts:2457-2458`, `disaster-desk.tsx:86`); no prior-damage timeline |
| Field-level truth per field | partial | partial | no | field board (`field-desk.tsx:1192-1305`); weather outlook settled vs forecast (`protocol.ts:2636-2656`, `field-stand-card.tsx:226`); no frost exposure or hail swath |
| Windows are real | partial | partial | no | crop-year strip (`work-window-strip.tsx:15-70`); today-only weather windows (`weather-strip.tsx:154-170`) |
| Repairs are records, once | partial | partial | no | repair on blocked asset watch (`water-desk.tsx:1989-2032`); tile rows without a repair (`:1808-1901`); winterisation card (`:1160-1275`) |
| Livestock feel the bands | partial | partial | no | THI, wind chill, threshold, danger, bedding (`animals-desk.tsx:1763-1819`, `protocol.ts:3935-3966`); no intake, water freeze, health effect or protect action |
| Legacy labelled | partial | partial | no | seedbank projection, carryover, resistance (`pest-desk.tsx:1268-1300`); resistance history (`:1134-1142`); vintage timeline (`perennial-desk.tsx:401-425`); no season legacy card |
| Work-window planner with day states | partial | partial | no | trafficability per field (`field-desk.tsx:1222-1230`); no day or operation picker |
| Irrigation bounded by right and deficit | partial | partial | no | right and stage checks in the wizard (`irrigation-pass-wizard.tsx:134-140`, `:227-246`); default 12 mm and 0-100 bound (`:123`, `:611-633`); planner has soil water vs capacity (`water-desk.tsx:1432-1500`) |
| Forecast versus fact | no | no | no | no resolved-day band is kept; calibration view unrendered (`protocol.ts:3265-3289`) |
| Compound campaign visible | partial | partial | no | compound ×N and campaign in the event hint (`disaster-desk.tsx:86`); no timeline |
| Teaching empty state | partial | no | no | strip returns null when weather is missing (`weather-strip.tsx:82`); no teaching state |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- No compound timeline: a second event is still a separate disaster card (`disaster-desk.tsx:86`), never a step that shows the prior hail, lodging or frost damage it landed on and the loss it added.
- No forecast-versus-fact strip. The 7-day rows start at today (`observation.ts:5749-5810`), so a settled day has no band from yesterday beside it. The calibration read exists but is hidden (`protocol.ts:3265-3289`, `observation.ts:5368`).
- The 7-day cells render only the `tMinC` band (`weather-strip.tsx:54-58`); `tMaxC` and `precipMm` bands are published (`protocol.ts:3702-3706`) and dropped, and a cell without a band says "band n/p".
- Work-window verdicts are today only and say so (`weather-strip.tsx:154-170`); there is no planner that marks future days trafficable, marginal or closed from settled soil water with the band beside it.
- The field board shows a frost-pocket offset and a hail risk multiplier as static microclimate numbers (`field-desk.tsx:1289-1296`), with no frost exposure forecast, no hail swath and no "not forecast" label for a missing value.
- Ponding is honestly split recorded versus modelled (`field-desk.tsx:1258-1261`), but the drainage row never states what it lowers and what it leaves behind (compaction); it only reports retention and its basis (`:1264-1268`).
- Tile rows show blowout and condition (`water-desk.tsx:1808-1901`) but carry no repair action and no once-only record; the repair lives on the separate asset watch (`:1989-2032`), and the winterisation card has no per-line repair receipt (`:1160-1275`).
- No herd climate card: the Grazing panel shows THI, wind chill, threshold, danger, drought factor and forage cover (`animals-desk.tsx:1763-1819`), but never intake, water freeze, the health effect and a protect action together.
- No season-start legacy card: seedbank, carryover and resistance are columns in the Pests weed screen (`pest-desk.tsx:1268-1300`), and perennial history is a separate timeline (`perennial-desk.tsx:401-425`).
- The irrigation wizard defaults to 12 mm (`irrigation-pass-wizard.tsx:123`) and bounds depth to 0-100 (`:611-633`) rather than to the field deficit or the water right, although the planner publishes both soil water and field capacity (`water-desk.tsx:1432-1500`).
- The per-field outlook projection is unrendered (`protocol.ts:2682-2691`, `observation.ts:5385`), so the engine's banded outlook is only visible when the field record happens to embed it (`field-stand-card.tsx:226`).

## Proposed UX

- **Weather strip, three rows:** Now (hazards and today's window verdicts), Next (the 3-day banded outlook as a day list with confidence words for temperature, rain and wind), Season (legacy chips: pest pressure, inoculum, perennial history). Each resolved day keeps a small "forecast 8-14 °C · settled 11 °C" line so the band and the fact live together, fed by the existing calibration read.
- **Work window planner:** operation and field pickers, then a 7-day grid whose cells are trafficable, marginal or closed from settled soil water, with the forecast band on a second line and the reason ("12 mm rain in 24 h") on the cell. A row action reserves the window; a missed window keeps its consequence sentence.
- **Compound timeline card:** one row per step - date, event ("hail"), field, the damage it landed on ("25% stand loss from the wind on day 188"), the loss it added, and the metric that moved. The first step is plain; each later step visibly stacks.
- **Field card:** soil-water gauge against field capacity, pond depth with recorded/modelled label, trafficability with its reason, frost exposure (or "not forecast"), hail swath when published, compaction kept after the pond clears, and the stand - plus the settled-versus-forecast outlook from `fieldOutlooks`.
- **Herd climate card:** heat index or windchill band, intake, water freeze, bedding, health effect and a protect action, with the days-to-sale gate when a withdrawal is running. The Grazing panel already supplies THI, wind chill and danger.
- **Tile and pipe card:** ponding, blowout, repair cost, crew and the one-time record; after a repair the pond stays until the engine clears it and the card says so.
- **Season legacy card at the first day of a year:** pest pressure, rotation inoculum, perennial yield history, each with a persisted/projection chip (the year-boundary report owns the full ledger).
- **Irrigation dialog:** the amount defaults to the field deficit and is bounded by both the deficit and the water right, labelled in mm with the frost gate and the cost before confirm.
- **Primary flow:** notice a band or a wet field -> open the planner -> pick a window -> confirm with cost and the missed-window consequence -> the settled weather posts against the band -> the field card updates -> the compound timeline adds a step if a second event lands -> the legacy card carries the residue to next year.
- **Empty state:** "No weather events yet. The strip fills as the first day settles."

## Data and server needs

- Render the existing per-field outlooks (`protocol.ts:2682-2691`) and forecast calibration (`:3265-3289`), and keep the settled value after resolution so the forecast-versus-fact line can render.
- Extend the weather day view to expose all published bands (`tMinC`, `tMaxC`, `precipMm` are on `WeatherDayView`, `protocol.ts:3702-3706`) and a confidence word.
- Add compound campaign steps to the weather or disaster projection: step index, event kind, field id, prior damage reference, added loss and the metric that moved. `DisasterEventView` already has `compoundFactor` and `campaignId` (`:2457-2458`).
- Add per-field frost exposure, hail swath and stand to the field projection, and label every missing one as not forecast.
- Extend the herd climate read beyond `HerdView`'s THI/danger/bedding fields (`:3935-3966`) with intake, water freeze and the health effect.
- Add a season legacy projection with a persisted/projection flag per row.
- Expose tile and pipe repair state (pending, done, once-key) and bind the repair action to the tile row (`water-desk.tsx:1808-1901`).
- Publish the per-field irrigation deficit (derivable from `soilWaterMm` and `fieldCapacityMm`, `water-desk.tsx:1432-1500`) so the dialog can default to it and bound the amount.
- Keep `redactSeeds` (`observation.ts:269`): weather and field values are not secret, but keep the rule for any embedded ids.

## Accessibility

- Keyboard path: Weather strip -> field -> action -> confirm; the field list keeps its order.
- Bands, warnings and damage are text plus icon; wind and hail never rely on colour or animation.
- Units are mm, km/h, degrees, bu, kg, dollars and days, all tabular.
- Reduced motion: the weather animation layer is off and the field change is a number and a sentence (`global.css:216-221`).
- Plain words for trafficable, swath, inoculum, GDD and windchill with first-use tooltips (`glossary.ts:45-48`, `:73-74`).
- At 360 px the weather strip reads as a day list, not a sideways scroll, and the compound timeline stacks each step with its damage.
- Window rows and Protect herd are at least 44 px, and axe reports no serious or critical violations on the field card and the forecast strip.

## Player mental model and learnability

- **Prerequisites:** weather affects crops, soil and animals, and a forecast is uncertain.
- **Likely misconception:** "Rain is the same as soil water, and the forecast is the weather." The correction: the field card separates rainfall from the moisture profile, and the band is a projection.
- **First success:** catching one work window before a storm and seeing the field spared.
- **Teaching order:** today's weather -> forecast band -> work window -> frost and hail -> ponding and tile -> compound steps -> herd heat and cold -> pest and perennial legacy.
- **Safe practice:** practice mode with the forecast band always shown and a low-stakes replant.

## Usability risks

- **The point forecast is read as certainty** - prevention: always show the band, the confidence and the forecast-versus-fact line; recovery: open the seven-day table.
- **A loss is blamed on the wrong cause** - prevention: the journal names the weather event and the affected field; recovery: the field history shows each event and its magnitude.
- **A warning arrives after the point of no return** - prevention: warnings count as met only when an action still exists; recovery: the enabling action stays on the card.
- **Trust risk: the compound loss looks arbitrary** - prevention: the timeline shows each step and its prior damage; recovery: the field record itemizes the loss by event.
- **A forecast band is remembered as settled weather** - prevention: the strip keeps the band beside the settled value after the day resolves; recovery: the forecast-versus-fact strip shows the miss.
- **Drainage is assumed to fix compaction** - prevention: the drain row states what it lowers and what it does not; recovery: the field card keeps the compaction value after the pond clears.
- **A 12 mm default is read as the recommended depth** - prevention: default to the deficit and show why; recovery: the per-zone table shows what the chosen depth leaves unmet.

## Emotional experience and pacing

- **Before:** calm attention to a forecast.
- **During:** tension as the window narrows and the numbers move.
- **After:** relief or weight depending on the outcome - both honest.
- **Peak and ending:** the peak is the confirmed field result right after a weather pivot; the ending is the legacy card at the next season's start. Remove blame for weather the player could not control.

## Juice and feedback moments

- **Forecast band shifts** (level 1): the band slides with one eased move and tabular numbers; reduced motion: static band and final numbers; sound: none.
- **Field outcome posts** (level 2): the field card settles on the new moisture or stand value; reduced motion: a short text highlight; sound: a soft rain or wind bed, opt-in.
- **Severe warning** (level 2): a calm amber card with the cause and the enabling action; reduced motion: static card with icon and text; sound: one low note, opt-in.
- **Compound storm** (level 3, milestone): the second step lands with the accumulated loss shown; reduced motion: final timeline; sound: a distant rumble, opt-in.

## Open questions

- Which forecast horizon is short enough to act on but long enough to plan?
- Should compound disasters be staggered or simultaneous for teachability?
- Is the swath map or the field card the better teacher of local weather?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forecast is always labelled as a projection and never mutates the farm.
- [ ] A second compound step lands on the prior damage without a reset.
- [ ] Hail, frost and ponding are shown per field, not as a farm average.
- [ ] Tile and pipe repairs post once and keep their record.
- [ ] The frost harvest gate agrees between the field and weather paths.
- [ ] Soil, water, pest and perennial legacy persist into the next crop year.
- [ ] Every planner row separates the forecast band (with confidence) from settled soil state.
- [ ] Irrigation is bounded by the water right and the field deficit, defaults to the deficit and is labelled in mm.
- [ ] The action dialog shows cost and missed-window consequence before confirm, and the receipt shows settled weather against the band.
- [ ] The weather strip and compound timeline fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] No forecast changes the farm by itself; only the settled day mutates it.

## Core dependencies (out of scope)

- Weather generation, climate regimes and the daily seed key are engine truth.
- Soil water, runoff, compaction, pest and perennial models are engine calibration; the UI displays them.
- Hail swaths, frost gates and work-window gates are engine rules; the UI shows their state.
- Forecast confidence and interval coverage are engine outputs; the UI never converts them into certainty.
