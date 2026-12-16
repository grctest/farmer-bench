# Weather compounding and seasonal legacy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Weather strip already labels seeded bands as estimates, the field board shows soil water, ponding, microclimate and trafficability per field, water covers tile blowouts and winterisation, and Pests exposes seedbank, carryover and resistance; but there is no compound timeline, no forecast-versus-fact strip, no hail swath or frost exposure, no herd climate card, no season-start legacy card and no work-window planner for future days.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/10-weather-compounding-and-seasonal-legacy.e2e.ts` · 8 expected · 6 unexpected · 0 flaky · 238 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A forecast is always labelled as a projection and never mutates the farm | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--8eae7-and-never-mutates-the-farm-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--8eae7-and-never-mutates-the-farm-/error-context.md) |
| A second compound step lands on the prior damage without a reset | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--708da-ior-damage-without-a-reset-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--708da-ior-damage-without-a-reset-/error-context.md) |
| Hail, frost and ponding are shown per field, not as a farm average | gap holds | gap: the board shows a frost-pocket offset and hail multiplier as static microclimate numbers - no frost exposure forecast, no hail swath, and a missing value is not labelled "not forecast" [assertion: Error: expect(locator).toBeVisible() failed] |
| Tile and pipe repairs post once and keep their record | gap holds | gap: tile rows show blowout and condition but carry no repair action and no once-only record, and the winterisation card has no per-line repair receipt [assertion: Error: expect(locator).toBeVisible() failed] |
| The frost harvest gate agrees between the field and weather paths | gap holds | gap: no frost harvest gate is shown on the field card or the weather strip to compare - and F10-03 shows the gate reads regime-blind weather while settlement applies the climate regime [assertion: Error: expect(locator).toBeVisible() failed] |
| Soil, water, pest and perennial legacy persist into the next crop year | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| Every planner row separates the forecast band (with confidence) from settled soil state | gap holds | gap: the work window planner is display-only with no day or operation picker, and no row puts a forecast band beside the settled soil state [assertion: Error: expect(locator).toBeVisible() failed] |
| Irrigation is bounded by the water right and the field deficit, defaults to the deficit… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByLabel('Irrigation depth in millimetres') · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--8f098-icit-and-is-labelled-in-mm-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--8f098-icit-and-is-labelled-in-mm-/error-context.md) |
| The action dialog shows cost and missed-window consequence before confirm, and the… | gap holds | gap: no action dialog states a missed-window consequence or shows settled weather against the band on its receipt [assertion: Error: expect(locator).toBeVisible() failed] |
| The weather strip and compound timeline fit 360 px without horizontal overflow; axe… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--1da7a-ous-or-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--1da7a-ous-or-critical-violations-/error-context.md) |
| No forecast changes the farm by itself; only the settled day mutates it | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--00f04-the-settled-day-mutates-it-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--00f04-the-settled-day-mutates-it-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A forecast is always labelled as a projection and never mutates the farm` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden.
- **New truth** - `A second compound step lands on the prior damage without a reset` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden.
- **New truth** - `Soil, water, pest and perennial legacy persist into the next crop year` was marked as a known gap but now passes; re-verify the surface and remove the marker.
- **New truth** - `Irrigation is bounded by the water right and the field deficit, defaults to the deficit…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByLabel('Irrigation depth in millimetres') · Expected: visible · Timeout: 20000ms.
- **New truth** - `The weather strip and compound timeline fit 360 px without horizontal overflow; axe…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden.
- **New truth** - `No forecast changes the farm by itself; only the settled day mutates it` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').first() · Expected: visible · Received: hidden.



### Notes

- The irrigation action dialog has no `Irrigation depth in millimetres` field.
- One `test.fail` marker now passes (soil/water/pest/perennial legacy) and should be re-checked.
- `[aria-label="Weather strip"]` is present but hidden this run: `locator resolved to <div class="pt-1 font-sans" aria-label="Weather strip">…</div>` with `unexpected value "hidden"` (4 tests).
<!-- test-run-evidence:end -->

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
| Forecast advisory and labelled | partial | partial | no | seeded forecast note and per-day est./settled labels (`weather-strip.tsx:5-7`, `:37-64`); "estimate · seeded" header (`:161-173`); future-day verdicts explicitly not published (`:152-159`) |
| Compound steps land on weakened state | no | no | no | incidents name an event and opened day (`disaster-desk.tsx:67-156`, `:226-286`) but no chain of prior damage and added loss |
| Field-level truth per field | partial | partial | no | field water and microclimate board (`field-desk.tsx:1192-1305`, rows built `:1036-1190`); no frost exposure forecast and no hail swath |
| Windows are real | partial | partial | no | crop-year `WorkWindowStrip` with wrap and days late (`work-window-strip.tsx:14-69`, `work-window.ts:57-133`); weather work windows are today-only chips (`weather-strip.tsx:143-159`) |
| Repairs are records, once | partial | partial | no | tile rows with condition, effective and blowout (`water-desk.tsx:1786-1903`); winterisation card and burst estimate (`:1158-1275`), burst banner (`:606-620`); no once-only statement |
| Livestock feel the bands | partial | partial | no | heat-stress suggestion (`suggestions.ts:230-256`), bedding alert (`farm-board.tsx:200`); no climate card with intake, water or health effect |
| Legacy labelled | partial | partial | no | weed seedbank now -> projection, carryover, resistance (`pest-desk.tsx:1165-1275`); resistance history (`:1125-1133`); vintage timeline (`perennial-desk.tsx:400-423`); field history (`crop-plan.ts:1018`, `observation.ts:3789-3800`) |
| Work-window planner with day states | partial | partial | no | trafficability per field on the board (`field-desk.tsx:1222-1231`, `:1295-1297`); the strip is display-only, with no day picker or operation picker |
| Irrigation bounded by right and deficit | partial | partial | no | right check (`irrigation-pass-wizard.tsx:226-245`), depth 0-100 mm (`:602-625`), zone table at the chosen depth (`:644-680`); the default is 12 mm, not the deficit |
| Forecast versus fact | no | no | no | no strip keeps the band beside the settled value after the day resolves |
| Compound campaign visible | no | no | no | today's chips only (`weather-strip.tsx:75-140`) |
| Teaching empty state | partial | no | no | the strip returns null when weather is missing (`weather-strip.tsx:73-74`); no "the strip fills as the first day settles" state |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- No compound timeline: a second storm is a separate disaster card (`disaster-desk.tsx:226-286`), never a step that shows the prior hail, lodging or frost damage it landed on and the loss it added.
- No forecast-versus-fact strip. Once a day settles, the band is gone from the strip; the player never sees whether the run forecast was right, and the "treat them as estimates" line (`weather-strip.tsx:170-173`) is the only honesty left.
- The 7-day cells show a band only for `tMinC` as p10-p90 (`weather-strip.tsx:50-54`); precipitation, wind and hail have no band and the cell prints "band n/p".
- Work-window verdicts are today only and say so (`weather-strip.tsx:152-159`); there is no planner that marks each future day trafficable, marginal or closed from settled soil water with the band beside it.
- The field board shows a frost-pocket offset and a hail risk multiplier as static microclimate numbers (`field-desk.tsx:1289-1292`) but no frost exposure forecast for the field, no hail swath, and a missing value is not labelled "not forecast".
- Ponding is honestly split recorded versus modelled (`field-desk.tsx:1136-1141`, `:1258-1261`), but the drainage row never states what it lowers and what it leaves (compaction).
- Tile rows show blowout and condition (`water-desk.tsx:1833-1858`) but carry no repair action and no once-only record; the winterisation card has a burst estimate and a checklist (`:1213-1234`) but no per-line repair receipt.
- No herd climate card: heat stress is a suggestion chip (`suggestions.ts:230-256`) and bedding is an alert (`farm-board.tsx:200`), never intake, water freeze, health effect and a protect action together.
- No season-start legacy card: seedbank, carryover and resistance are three columns buried in the Pests desk weed screen (`pest-desk.tsx:1165-1275`), and perennial history is a separate timeline (`perennial-desk.tsx:400-423`).
- The irrigation wizard defaults to 12 mm (`irrigation-pass-wizard.tsx:121`) and the depth slider is bounded 0-100 rather than by the field deficit.
- The weather strip has no campaign state (heat dome, wet run, spike) persisted across days beyond today's chips (`weather-strip.tsx:75-140`).

## Proposed UX

- **Weather strip, three rows:** Now (hazards and today's window verdicts), Next (the 3-day banded outlook as a day list with confidence words), Season (legacy chips: pest pressure, inoculum, perennial history). Each resolved day keeps a small "forecast 8-14 °C · settled 11 °C" line so the band and the fact live together.
- **Work window planner:** operation and field pickers, then a 7-day grid whose cells are trafficable, marginal or closed from settled soil water, with the forecast band on a second line and the reason ("12 mm rain in 24 h") on the cell. A row action reserves the window; a missed window keeps its consequence sentence.
- **Compound timeline card:** one row per step - date, event ("hail"), field, the damage it landed on ("25% stand loss from the wind on day 188"), the loss it added, and the metric that moved. The first step is plain; each later step visibly stacks.
- **Field card:** soil-water gauge against field capacity, pond depth with recorded/modelled label, trafficability with its reason, frost exposure (or "not forecast"), hail swath when published, compaction kept after the pond clears, and the stand.
- **Herd climate card:** heat index or windchill band, intake, water freeze, bedding, health effect and a protect action, with the days-to-sale gate when a withdrawal is running.
- **Tile and pipe card:** ponding, blowout, repair cost, crew and the one-time record; after a repair the pond stays until the engine clears it and the card says so.
- **Season legacy card at the first day of a year:** pest pressure, rotation inoculum, perennial yield history, each with a persisted/projection chip (the year-boundary report owns the full ledger).
- **Irrigation dialog:** the amount defaults to the field deficit and is bounded by both the deficit and the water right, labelled in mm with the frost gate and the cost before confirm.
- **Primary flow:** notice a band or a wet field -> open the planner -> pick a window -> confirm with cost and the missed-window consequence -> the settled weather posts against the band -> the field card updates -> the compound timeline adds a step if a second event lands -> the legacy card carries the residue to next year.
- **Empty state:** "No weather events yet. The strip fills as the first day settles."

## Data and server needs

- Extend the weather day view with a band per variable (temperature, precipitation, wind, hail) and a confidence word, plus the settled value kept after resolution so the forecast-versus-fact line can render.
- Add compound campaign steps to the weather or disaster projection: step index, event kind, field id, prior damage reference, added loss and the metric that moved.
- Add per-field frost exposure, hail swath and stand fields to the field projection, and label every missing one as not forecast.
- Add a herd climate projection: heat index or windchill band, intake, water freeze, bedding and health effect.
- Add a season legacy projection with a persisted/projection flag per row.
- Expose tile and pipe repair state (pending, done, once-key) and bind the repair action to the row.
- Publish the per-field irrigation deficit so the dialog can default to it and bound the amount by it.
- Keep `redactSeeds` (`observation.ts`): weather and field values are not secret, but keep the rule for any embedded ids.

## Accessibility

- Keyboard path: Weather strip -> field -> action -> confirm; the field list keeps its order.
- Bands, warnings and damage are text plus icon; wind and hail never rely on colour or animation.
- Units are mm, km/h, degrees, bu, kg, dollars and days, all tabular.
- Reduced motion: the weather animation layer is off and the field change is a number and a sentence (`global.css:216-221`).
- Plain words for trafficable, swath, inoculum, GDD and windchill with first-use tooltips (`glossary.ts:44-51`, `:73`).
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
