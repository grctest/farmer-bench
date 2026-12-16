# Seeing a storm as a footprint across fields - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/05-spatial-convective-rain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already draws a convective cell, resolves rain per field by distance with a published correlation scale, persists per-field rain totals and field coordinates, and even exposes a pairwise exposure tool; but every field-facing surface is a flat card grid with no positions, zones or storm overlay, per-field rain is never compared side by side, and the exposure tool has no guided entry point.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/05-spatial-convective-rain-farmer.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The map shows each field's position, zone and distance before a layout decision | gap holds | gap: there is no farm map - the Field desk is a card grid and each field publishes locationM only in the engine payload, never as a pin, zone or distance; get_field_status does not even publish locationM or gridRef (stage 1) [assertion: Error: expect(locator).toBeVisible() failed] |
| A storm card shows per-field rain sorted by distance from the cell centre | gap holds | gap: no Storm footprint card exists - per-field rain is a scalar per block and the distance from a cell centre is never shown or sorted; the seeded cell is drawn but no tool returns convectiveCellForDay (SCR-06), and on the grid path the field and cell convective factors compound so the effective decay is roughly twice as steep (SCR-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| Two neighbouring fields can be compared and their shared-weather state shown | gap holds | gap: the farm opens with one field, and there is no compare tool or shared-weather chip - get_spatial_exposure is not curated; it already returns pairwise distanceKm and correlation, but no guided entry point exists (stage 4) [assertion: Error: expect(locator).toBeVisible() failed] |
| The diversification planner compares spread and concentrated layouts with both flood… | gap holds | gap: there is no diversification planner, no layout comparison and no flood or dry risk bars; the persona lens prices soil water directly instead of footprint dispersion (SCR-08) and no committed artifact measures a diversification delta (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any correlation or cell value the engine does not publish shows an unavailable state,… | gap holds | gap: no correlation or cell value is shown at all, so no unavailable state exists for one either; the realized cell exposure is not observable through any tool (SCR-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the map, gauge card or planner; fields… | gap holds | gap: the Field desk lists the field as the raw engine id F-001 without a name or hectares, and there is no map, gauge card or planner; the observation row also omits locationM inside its microclimate block even though the sibling key exists one line above (stage 1) [assertion: Error: the tool name "get_grid_status" must not appear] |
| Distance is in km with one decimal, rain in mm, and every correlation is labelled an… | gap holds | gap: distance in km with one decimal, and a correlation labelled an estimate with its scale, appear nowhere - there is no map or planner; the published correlation scale is 8.5 km (convectiveRainCorrelation = exp(-d / 8.5 km)) but the decay scale is never validated (SCR-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| The planner shows both flood and dry risk for both layouts before the player acts on… | gap holds | gap: no planner, no risk bars for either layout, and no persistent comparison receipt; the exposure tool publishes geometry and an average correlation only, with no portfolio risk or diversified-versus-concentrated verdict (stage 4) [assertion: Error: expect(locator).toBeVisible() failed] |
| A field with no gauge reading shows "no reading", never 0 mm; an unpublished… | gap holds | gap: there is no per-field gauge card, so a missing reading is not distinguished from 0 mm, and correlation is never mentioned; 24h/48h rain chips render only when rain is non-zero, which conflates zero with no reading [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: two neighbouring fields under one cell receive different mm… | gap holds | gap: one field exists, there is no storm cell, no per-field mm table sorted by distance, and no list/map pair to compare; adjacent fields do not even share temperature anomalies because tempOffset is drawn independently per fieldId (SCR-02) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A farm map with each field's position, zone and distance, so shared weather can be reasoned about.
- A storm drawn as a footprint with a fading edge, so rain reads as distance-decayed rather than all-or-nothing.
- Per-field gauges: each field's rain and soil moisture compared with its neighbours.
- A compare-two-fields tool: distance, shared zone and correlation when published.
- A diversification planner comparing spread and concentrated layouts on both flood and dry risk.
- A season exposure panel with per-field dots rather than one farm average.
- Settlement that reflects each field's correlated rain, and a lesson explaining why fields 2 km apart flood together while a field 20 km away stays dry.
- Brief Manual field and zone pickers; AI cockpit spatial calls with per-field values and rejected codes.
- Never hide the distance behind a correlation, the fact that the footprint is an estimate, or which fields shared a cell.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field positions, zones and distances | no | no | no | Each field publishes `locationM` and a microclimate profile (`src/farmbench/engine/observe-views.ts:3790-3802`), but `FieldTile` keeps only id, label, crop, stage, acres, risk and sensors (`src/_astro/src/game/view-model.ts:59-69`) and the farmstead board is a responsive card grid with procedural CSS visuals (`components/game/farm-board.tsx:476-586`) |
| Storm footprint | no | no | no | The convective cell is drawn in the engine (`src/farmbench/engine/weather.ts:331-350`) and field rain decays with distance (`weather.ts:855-900`; `calibrated-weather.ts:249-266`), but no cell centre, radius or fade edge reaches a component |
| Per-field rain gauge | partial | partial | no | `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm` and `weatherOutlook` are projected per field (`observe-views.ts:3653-3663,3827-3850`); fields show 24h/48h chips only when rain is non-zero (`src/_astro/src/game/crop-plan.ts:76-88`) and the Field environment board shows season rain one field per block, capped at six (`components/game/field-desk.tsx:1199,1269-1283,1320-1322`) |
| Compare two fields | no | no | no | No component compares fields; `get_spatial_exposure` returns pairwise distances and correlations (`src/farmbench/tools/registry/quotes.ts:947-1000`) but is not curated (`src/_astro/src/game/action-catalog.ts` has no entry) |
| Diversification planner | no | no | no | No layout or risk surface exists; the map is a card grid |
| Exposure panel in recap | no | no | no | The recap's weather rows are season rain, gap, regime and heat dome (`src/_astro/src/game/season-recap.ts:350-415`); no per-field plot |
| Shared-weather chip | no | no | no | `convectiveRainCorrelation` is an engine function (`calibrated-weather.ts:256-264`) with no client projection |
| Empty state | no | n/a | n/a | No spatial surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The map is not a map.** `FarmBoard` is a card grid; position, bearing, zone and adjacency - the things shared weather depends on - are absent even though the engine publishes each field's coordinates.
- **One farm, one sky.** The HUD prints one high/low/rain line (`components/game/farm-summary.tsx:236-245`); per-field differences exist in the payload but never appear side by side.
- **No storm event.** The cell and the decay are engine-only; the journal never says which fields a cell crossed.
- **The comparison tool is hidden.** `get_spatial_exposure` already computes pairwise distances, correlations and an average correlation, but a student cannot reach it from a field, and its raw output is not a player surface.
- **No diversification reasoning.** The player cannot test a layout, and there is no risk estimator for flood or dry spells.
- **No exposure history.** Season rain per field is one scalar; the recap plots nothing, so a dry field can hide behind a wet one.
- **Microclimate is a text line.** The Field environment board prints elevation, frost pocket, drydown and hail multiplier (`field-desk.tsx:1284-1294`), but nothing shows where the fields sit relative to each other.

## Proposed UX

- **One Farm map card with a view switch** (not two maps): `Fields` (the current card grid) and `Country` (positions). The Country view draws field pins with names and hectares at their coordinates, distance rings at fixed intervals, and an optional storm overlay with a solid core and a dashed fade edge. A list toggle gives the same rows in text for non-spatial players.
- **Storm footprint card in the journal** when a cell crosses the farm: the cell's centre and intensity as words (`strong cell, centre 3 km west of Home`), then a small table sorted by distance - `Field · Distance km · Rain mm` - so decay is visible in one glance. The footer says `Footprint is an estimate from the seeded cell; per-field rain is settled.`
- **Field gauge card** on a pin: `Home 19 mm · nearest Mill 12 mm · 7 mm more`, plus `Shared weather: yes, 1.4 km apart` only when the correlation is published; otherwise `Correlation not published - distance shown`.
- **Compare mode** on the map: select two pins and read distance, shared zone and the same shared-weather chip; read-only, and it never moves a field.
- **Diversification planner, staged:** first a layout table showing, for the current and an alternative grouping, which fields sit within 8.5 km of each other (the published decay distance) and therefore share storms. Risk bars appear only when the engine estimator exists; until then the panel says `Risk estimate not published` rather than inventing one.
- **Exposure panel in the recap:** one dot cluster per field of its season rain, with the farm mean as a line, once per-storm history is projected; until then a plain table of per-field season mm.
- **Empty state:** `No storm has crossed the farm yet. The map fills in as weather moves.` with a link to the weather row.
- **Primary flow:** open the Farm map -> switch to Country -> inspect a pin's gauge -> compare two pins -> read the storm card in the journal -> test a layout -> review the exposure panel at season end.

## Data and server needs

- Project the day's convective cell (`xM`, `yM`, `intensity`) and each field's distance to it, plus a `sharedWeather` pair read using the published correlation scale. The engine values exist (`weather.ts:331-350,855-900`; `calibrated-weather.ts:256-264`); the projection is the work.
- Curate `get_spatial_exposure` or project its `pairs` and `averageCorrelation` into `desks` so the compare card can quote the engine (`quotes.ts:947-1000`).
- Add `isWetDay` and the per-day precipitation band to the weather list if the storm day is to be marked in the 7-day rows (`src/_elysia/app/src/protocol.ts:3177-3204`).
- Expose a bounded per-storm history per field (day, mm, cell intensity) for the exposure panel; today only 24h/48h/season totals are persisted (`src/farmbench/engine/state/field-state.ts:269-271`).
- Keep the correlation labelled with its scale and the distance it used, and keep `redactSeeds` unchanged; the cell geometry is seed-derived but the seed stays hidden.

## Accessibility

- Keyboard path: Farm map -> view switch -> pin list -> gauge card -> compare, with focus order following the field list rather than map position.
- The storm core and fade edge use pattern as well as colour; pins carry names, not only icons.
- Distances in km with one decimal; rain in mm; the correlation chip always names its scale.
- Reduced motion: the storm overlay is static per day with a direction arrow; pans are instant.
- The map always has a list view with the same data.
- At 360 px the map falls back to the list view and the planner's two mini-maps stack with full-width risk bars; pins and layout choices stay 44 px targets.

## Player mental model and learnability

- **Prerequisites:** weather varies over space, and fields differ in soil and drainage.
- **Likely misconception:** one farm has one weather. The footprint table sorts fields by distance and shows their mm, so the "one sky" assumption breaks with evidence.
- **First success:** finding two fields that got very different rain from one storm and seeing distance explain it.
- **Teaching order:** field positions -> per-field gauges -> storm footprint -> shared-weather compare -> diversification reasoning -> recap.
- **Safe practice:** Practice mode with a fixed seed; layout comparisons never move a field.

## Usability risks

- **Diversification is assumed to always help** - prevention: the planner shows both flood and dry risk when the estimator exists, and says `not published` until it does; recovery: the exposure panel explains the season's actual result.
- **Correlation is read as causation** - prevention: the card says `shared weather, distance-decayed`, never `one field flooded the other`; recovery: the footprint shows the cell.
- **A field average hides a dry field** - prevention: the exposure panel plots every field; recovery: the gauge card drills into one.
- **A missing gauge is read as dry** - prevention: the pin says `no reading yet`, never 0 mm; recovery: the gauge card lists the last reading day.
- **Trust risk:** a correlation number can look precise - prevention: label it an estimate with its scale and the distance it used.

## Emotional experience and pacing

- **Before:** curiosity and a little unease as the cell forms.
- **During:** engagement while reading the footprint and testing layouts.
- **After:** relief that the spread hedged, or an honest lesson that this storm hit the whole cluster.
- **Peak and ending:** the peak is the storm landing and the per-field table resolving; the ending is the exposure panel across the season. Remove the sense that weather is arbitrary: every field's number is attributed.

## Juice and feedback moments

- **Storm crosses the farm** (level 2): the footprint sweeps the Country map and each pin's gauge ticks to its settled mm as it is passed; reduced motion: pins update in distance order with no sweep; sound: a rain swell that fades with distance, opt-in.
- **Layout comparison settles** (level 2): the two grouping highlights animate to their result and the closer cluster is badge-marked; reduced motion: final highlights; sound: none.
- **Season exposure panel** (level 3, season milestone): per-field dot clusters settle with the farm mean line; reduced motion: final plot; sound: a short wind bed, opt-in.

## Open questions

- What distance unit and ring spacing make correlation legible without turning the map into a diagram?
- Should the planner show risk as a probability, a range, or a plain `hedged / exposed` label?
- Do students read per-field dots better than a table of field averages?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The map shows each field's position, zone and distance before a layout decision.
- [ ] A storm card shows per-field rain sorted by distance from the cell centre.
- [ ] Two neighbouring fields can be compared and their shared-weather state shown, with `not published` when correlation is unavailable.
- [ ] The diversification planner compares spread and concentrated layouts with both flood and dry risk, or says the estimator is not published.
- [ ] Any correlation or cell value the engine does not publish shows an unavailable state, not a guess.
- [ ] No raw tool name, JSON or field id appears on the map, gauge card or planner; fields are named with their hectares.
- [ ] Distance is in km with one decimal, rain in mm, and every correlation is labelled an estimate with its scale.
- [ ] A field with no gauge reading shows `no reading`, never 0 mm.
- [ ] A test names the behaviour: two neighbouring fields under one cell receive different mm sorted by distance, and the list view matches the map.

## Core dependencies (out of scope)

- The convective cell draw, distance decay, correlation scale and per-field weather resolution are engine systems (`weather.ts:331-350,855-900`, `calibrated-weather.ts:249-266`); the UI displays their output.
- Field locations and zone assignment come from the engine's field identity (`observe-views.ts:3790-3802`).
- A correlated flood/dry risk estimator for layout comparison is engine authority; until it exists the planner shows only the shared-storm grouping.
- Per-field yield and settlement from the rain each field received remain engine authority.
