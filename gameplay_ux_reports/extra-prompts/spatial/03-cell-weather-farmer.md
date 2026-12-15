# Cell-weather farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/03-cell-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard shows a labelled whole-field weather strip with seeded estimates, band uncertainty and per-field soil water, microclimate and spray-stop context (`weather-strip.tsx:73-180`, `field-desk.tsx:1197-1326`), but no per-cell weather layer, cell inspector, hail-swath card or determinism check reaches the player even though the engine simulates per-cell weather.

## What the prompt asks for

- Per-cell rain, temperature and hail under Realism, with any map-detail downgrade visible before the player acts.
- Trust repetition: the same seed and day produce the same deltas, so yesterday's plan still holds.
- Rain that refills moisture in the cells it hits, shown on the field card.
- Temperature delta that feeds crop heat and quality rather than a side panel.
- An honest hail band: a contiguous swath that debits physical quality on the cells it crosses.
- Live values only: a helper nothing consumes is marked unavailable, not shown as real.
- Under Standard, the grid weather layer says it is not simulated while the whole-field weather stays available.
- A season report with pass, fail or unavailable for each part of the weather path.
- A Weather layer, field weather row, morning briefing, drift card, LOD notice and Weather evidence card.
- A cell inspector with source labels; a hail swath card with affected acres and quality debit; a determinism chip; an unavailable card; a detail selector (1 m / 5 m / 10 m).
- Before commitment: hail timing and drift warning. After: cells wetted, hail cells and quality delta.
- Forecasts styled differently from observations; never a plausible number for an unwired helper.
- A spray deal block (drift cells, hail risk, cost) before Confirm, and a receipt that keeps the forecast beside the actual.
- A crew that will not spray in high wind without an override that shows drift first.
- Accessibility: pattern plus icon plus text, keyboard grid navigation, a table view, mm/degrees/acres, reduced motion, and a first-use definition of "drift".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Whole-field weather with day outlook | yes | yes | no | `weather-strip.tsx:73-180` in the farm summary (`farm-summary.tsx:367`) and `weather-card.tsx:70-158` on the play screen; data `WeatherView`/`WeatherDayView` (`protocol.ts:3210-3237`) |
| Forecast labelled as estimate | yes | partial | no | `weather-strip.tsx:55-61` marks each day "est." or "settled", `161-164` says "estimate · seeded", `170-173` explains missing bands; `weather-card.tsx:116-136` shows the same days with no per-day estimate label |
| Same seed and day give the same outlook | partial | partial | no | Future days are generated from the run seed in `observation.ts:4744-4787` (deterministic `dailyWeather`), but the UI never states or checks it; no determinism chip exists |
| Per-cell rain, temperature and hail | no | no | no | The projection is day-level only (`protocol.ts:3210-3237`); the engine's per-cell field exists (`weather-field.ts:1-14`, `216-345`) and is consumed by the grid tick (`grid-tick.ts:960-1015`) |
| Cell inspector with value sources | no | no | no | No cell grid exists; the farm map is schematic tiles (`farm-map.tsx:89-121`) |
| Hail swath card and quality debit | no | no | no | Only a per-field microclimate multiplier (`field-desk.tsx:1288-1293`, from `observe-views.ts:3798`) and hail insurance category (`insurance-plan.ts:48`); no swath, acres or debit |
| Field weather row / moisture change | yes | partial | no | `field-desk.tsx:204-215` shows rain 24h/48h and ponding; `1232-1283` shows soil water gauge, field capacity, wilting point, drainage and season rain against the regional normal |
| Thermal effect on crop quality | partial | no | no | Day-close thermal channel and fallback are shown (`grid-telemetry.tsx:744-756`), but the temperature delta is not tied to a visible cell weather read |
| Standard-season explanation | no | no | no | `grid-telemetry.tsx:373` says no grid has been allocated yet; no copy names the ruleset as the reason (ruleset id only at `farm-summary.tsx:276-281`) |
| LOD downgrade notice | partial | no | no | Grid telemetry lists degraded fields and reasons (`grid-telemetry.tsx:379-380`, `485-497`); the weather strip never mentions a downgrade |
| Drift card (forecast versus actual) | no | no | no | Only `sprayStop.driftCode/risk/tolerance` (`field-desk.tsx:1300-1316`); no forecast, no cells, no actual |
| Weather evidence card | partial | no | no | `season-recap.ts:355-380` reports season rain and gap to normal; `589-756` has no weather-path rows (seeded delta, live wiring, thermal, hail, crop, spray) |
| Detail selector (1 m / 5 m / 10 m) | no | no | no | No detail control exists anywhere in the frontend; `cellM` appears only in grid telemetry (`grid-telemetry.tsx:41-43`, `104-110`) |
| Spray deal block with hail risk | no | no | no | The preview is generic (`action-dialog.tsx:467-505`); weather context is not part of the deal |

Legend: yes = the surface carries the requirement today; partial = some published value or a generic surface exists but the requirement's core interaction is missing; no = no player-facing affordance.

## Gaps

- There is no Weather layer or cell inspector; the map has no overlays at all (`farm-map.tsx:89-121`), and the spatial projection publishes no weather fields (`protocol.ts:3765-3794`).
- Per-cell weather is simulated but not observed: `cellWeatherInputs` is called in `grid-tick.ts:1011`, yet `observation.ts` projects only day-level `weather.today` and the seeded outlook (`4716-4815`).
- Hail is a multiplier in a microclimate sentence (`field-desk.tsx:1291-1292`), not a band with affected acres and a quality debit; stand-level hail damage exists in the engine (`observe.ts:1260`, `observe-views.ts:3871-3873`) but no card presents it.
- The determinism guarantee is invisible; nothing lets the player compare two reads of the same seed and day, and there is no history view for weather (only run comparison in `CompareScreen.tsx`).
- The LOD notice lives on the Grid telemetry card (`grid-telemetry.tsx:485-497`) while the weather strip never says the weather may be smoothed - a player reading the forecast cannot know detail was reduced.
- Forecast-versus-observation styling is inconsistent between surfaces: Guided labels estimates (`weather-strip.tsx:55-61`), the Manual weather card does not (`weather-card.tsx:116-136`).
- Drift is a code and a risk number, with no direction, no affected cells and no actual-after-the-pass; the glossary has no "drift" entry.
- No Standard-season message explains why per-cell weather is absent; the grid card's "first Night tick" copy implies it will appear.
- Weather evidence is thin: season rain and a regional gap, with no rows for seeded delta, live wiring, thermal, hail, crop or spray outcome (`season-recap.ts:355-380`).
- There is no detail selector, so a player on a large field cannot trade precision for memory or see the current rung and its cell size.

## Proposed UX

- **Weather layer:** a toggle on the field map with a legend in mm, °C and acres. Rain as drops, temperature as a warm band, hail as a white hatch. A caption names the day and the detail rung ("day 143 · 5 m · from the live tick").
- **Cell inspector:** a keyboard-navigable grid; the focused cell shows moisture mm, temperature, hail exposure and the source of each value ("live tick", "smoothed at 5 m", "unavailable"). A table view mirrors the values for screen readers.
- **Hail swath card:** band shape, affected acres, cells crossed and the quality debit once it lands, with the word "estimate" before the day closes and "actual" after.
- **Determinism chip:** "Same seed and day gives the same weather" plus a check when two reads match; a mismatch keeps both receipts and offers "file a finding".
- **Unavailable card:** under Standard, "Grid weather is not simulated in Standard seasons" followed by the whole-field weather that is available, rather than a fake grid.
- **Detail selector:** a labelled 1 m / 5 m / 10 m control with the current rung, cell size and a memory note per rung, defaulting to the last used.
- **Drift card in the spray dialog:** direction, estimated cells and an "estimate" label that becomes "actual" after the pass; the deal footer adds hail risk and drift cells to cost and cash after.
- **Receipt:** cells wetted, hail cells and quality delta beside the forecast it replaces; no toast.
- **Progressive disclosure:** whole-field weather first, the cell layer and inspector under Realism, then hail tracking, drift planning, day comparison and the evidence card.

## Data and server needs

- Project a bounded per-cell weather summary (or sampled cells with rain, temperature, hail and drift) into `SpatialView` or a sibling weather projection; today nothing from `weather-field.ts` reaches the protocol.
- Publish the hail swath geometry summary (cells, acres, intensity) and the quality debit per field.
- Publish the detail rung, cell size and a smoothing flag with the weather, plus the LOD notice reason, so the layer can label itself honestly.
- Add a determinism check field (two digests or a match flag) to the weather projection, or expose the seed/day key so the client can show a check without recomputing.
- Publish drift forecast and actual per spray order; the current field block carries only a decision code, risk and tolerance (`field-desk.tsx:1108-1124`).
- Carry a ruleset/grid-enabled reason so the UI can distinguish "not yet allocated" from "not simulated in this season" (`grid-tick.ts:584-588`).

## Accessibility

- Weather must use pattern, icon and text: rain drops, hail hatch, warm band - never colour alone. The current strip is text chips only (`weather-strip.tsx:97-141`), which is a solid baseline but carries no map meaning.
- The cell grid needs arrow-key navigation and a table equivalent; no interactive grid exists today.
- Units mm, °C and acres on every number; the 7-day cells already show mm and degrees (`weather-strip.tsx:44-53`), but the band line prints a p10-p90 ° range without naming which variable it describes (`weather-strip.tsx:50-54`).
- Forecasts must be visually distinct from observations on every surface, not just the Guided strip.
- Reduced motion removes falling rain and marching hail; the static layer must carry the same meaning.
- At 360 px the legend, inspector and drift card stack without overflow; the fixed seven-column grids (`weather-strip.tsx:165-169`, `weather-card.tsx:116`) are the tightest current elements.
- Axe: overlay accessible names must match the legend words ("hail", "rain", "warm"), never a raw layer id.
- "Drift" needs a first-use explanation ("spray carried by the wind") - there is no glossary entry today.

## Player mental model and learnability

- **Prerequisites:** the student knows weather varies across a field and that wind carries spray.
- **Likely misconception:** "It rained at the farmhouse, so the field is wet." The correction is the field card separating rainfall from the moisture profile, and the cell inspector showing both.
- **First success:** opening the Weather layer and finding a dry cell worth spraying.
- **Teaching order:** whole-field weather, the cell layer, the hail band, drift, then the evidence card.
- **Safe practice:** a practice season where forecasts are estimates and no spray is committed until confirm.

## Usability risks

- **The forecast is read as settled** - prevention: dotted styling and an "estimate" label on every surface; recovery: the receipt compares forecast against actual.
- **An LOD downgrade hides a cell** - prevention: a downgrade banner and a "smoothed" label on the layer; recovery: raise detail.
- **Trust risk: the layer shows values from a helper the tick never uses** - prevention: every value names its source; recovery: unwired sources are marked unavailable in the evidence card.
- **The hail band is read as a single row** - prevention: the band card shows affected acres and cells; recovery: the cell inspector.
- **A dry-looking cell is actually wet because the layer is smoothed** - prevention: the "smoothed" label rides on every value at reduced detail; recovery: raise detail or open the inspector.
- **The detail selector silently changes the numbers** - prevention: the selected rung and cell size stay visible beside the layer; recovery: the history comparison re-reads both days at the same detail.

## Emotional experience and pacing

- **Before:** anticipation of the sky.
- **During:** watchfulness - planning around a moving band.
- **After:** relief when the plan avoids hail; humility when it does not.
- **Peak and ending:** the hail band crossing the map with its quality receipt is the peak; the ending is a season of weather you can explain. Remove the feeling that weather is random noise.

## Juice and feedback moments

- **Rain crosses** (level 2): drops sweep the wet cells; reduced motion: static tint; sound: soft rain, opt-in.
- **Hail lands** (level 3): the hatch marches across and the damage count ticks; reduced motion: static band and count; sound: muffled taps, opt-in.
- **Determinism check** (level 1): a small matching fingerprint appears beside both reads; reduced motion: static check; sound: none.

## Open questions

- Should students see raw mm and degrees, or only "wet", "dry" and "hot" first?
- Is the hail band better as a forecast or as a surprise with a clear receipt?
- How much weather history should the map keep?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The same seed and day show the same weather values on re-read.
- [ ] The Weather layer distinguishes a forecast from an observation.
- [ ] Hail shows a contiguous band and a quality debit on the cells it hits.
- [ ] Under Standard the grid weather layer is unavailable with a reason, never a fake grid.
- [ ] Every weather value names its source, and an unwired source is marked unavailable.
- [ ] A map-detail downgrade is visible before the player acts.
- [ ] Every weather number is bounded and unit-labelled (mm, degrees, acres), and the detail selector shows its current value and default.
- [ ] The deal (drift cells, hail risk, cost) is visible before the spray commits, and the result ends in a receipt that keeps the forecast beside the actual.
- [ ] No layer id, helper name or raw enum appears on the map; "unavailable" replaces any value the live tick does not publish.
- [ ] At 360 px there is no horizontal overflow, the overlay controls are 44 px, and axe is clean with the layer open.
- [ ] A test names the behaviour: two reads at the same seed and day produce identical layer values and the determinism chip shows a match.

## Core dependencies (out of scope)

- Per-cell weather generation, the hail swath and the grid tick are engine-owned (`farmbench/engine/spatial/weather-field.ts`).
- The wiring status of the exported weather-inputs helper is engine-owned; the UI does not simulate it.
- Crop and spray responses to weather are engine-owned; the UI displays the outcome.
