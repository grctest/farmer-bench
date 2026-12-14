# Seeing a storm as a footprint across fields - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/05-spatial-convective-rain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already resolves rain per field by distance from a convective cell, persists per-field rain totals and positions, and publishes a per-field weather outlook, but the farm map is an acre-sized treemap with no positions, zones or storm overlay, and no surface compares two fields' rain.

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
| Field positions, zones and distances | no | no | no | Each field carries `locationM` and a microclimate readout (`observe-views.ts:3165-3175`), but `FieldTile` keeps only id, label, crop, stage and acres (`view-model.ts:32-38,130-146`) and the map lays fields out by acreage (`map-layout.ts:1-16`, `farm-board.tsx:120-190`) |
| Storm footprint | no | no | no | The convective cell is drawn in the engine (`weather.ts:330-360`) and field rain decays with distance (`weather.ts:866-900`), but no cell centre, radius or fade edge reaches the projection or a component |
| Per-field rain gauge | partial | partial | no | `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm` and `weatherOutlook` are projected per field (`observe-views.ts:3032-3044,3180-3207`); fields show only 24h/48h chips when rain is non-zero (`crop-plan.ts:76-88`) and the forecast line exists only on the stand card (`field-stand-card.tsx:133-154`) |
| Compare two fields | no | no | no | No component or projection compares fields; neighbour distance exists for neighbours, not fields (`observe-views.ts:1700-1713`) |
| Diversification planner | no | no | no | No layout or risk surface exists; only the map card |
| Exposure panel in recap | no | no | no | `buildSeasonRecap` has no weather or exposure section (`season-recap.ts:295-303`) |
| Shared-weather chip | no | no | no | `convectiveRainCorrelation` is an engine function (`calibrated-weather.ts:256-264`) with no projection to the client |
| Empty state | no | n/a | n/a | No spatial surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The map is not a map.** `FarmBoard` is an acre-weighted treemap with a terminal-style header (`farm-board.tsx:120-190`); position, bearing, zone and adjacency - the things shared weather depends on - are absent even though the engine knows each field's coordinates.
- **One farm, one sky.** The HUD prints a single high/low/rain line (`farm-summary.tsx:83-89`); per-field differences exist in the payload but never appear side by side.
- **No storm event.** The convective cell and the decay are engine-only; the journal never says which fields a cell crossed.
- **No comparison surface.** There is no pair view, no distance ring and no shared-weather label; the correlation function is unpublished to the UI.
- **No diversification reasoning.** The player cannot test a layout, and there is no risk estimator for flood or dry spells.
- **No exposure history.** Season rain per field is one scalar; the recap plots nothing.

## Proposed UX

- **One Farm map card with a view switch** (not two maps): `Fields` (today's acre treemap) and `Country` (positions). The Country view draws field pins with names and hectares at `locationM`, distance rings at fixed intervals, and an optional storm overlay with a solid core and a dashed fade edge. A list view toggle gives the same rows in text for non-spatial players.
- **Storm footprint card** in the journal when a cell crosses the farm: the cell's centre and intensity as words (`strong cell, centre 3 km west of Home`), then a small table sorted by distance - `Field · Distance km · Rain mm` - so decay is visible in one glance. The footer states `Footprint is an estimate from the seeded cell; per-field rain is settled.`
- **Field gauge card** on the map pin: `Home 19 mm · nearest Mill 12 mm · 7 mm more` plus `Shared weather: yes, 1.4 km apart` only when the correlation is published; otherwise `Correlation not published - distance shown`.
- **Compare mode** on the map: select two pins and read distance, shared zone and the same shared-weather chip; it is a read-only comparison and never moves a field.
- **Diversification planner, staged:** first a layout table that shows, for the current and an alternative grouping, which fields sit inside 8.5 km of each other (the published decay distance) and therefore share storms. The risk bars come only when the engine estimator exists; until then the panel says `Risk estimate not published` rather than inventing one.
- **Exposure panel in the recap:** one dot cluster per field of its season rain, with the farm mean drawn as a line, once a per-storm history is projected; until then a plain table of per-field season mm.
- **Empty state:** `No storm has crossed the farm yet. The map fills in as weather moves.` with a link to the Weather strip.

## Data and server needs

- Project the day's convective cell (`xM`, `yM`, `intensity`) and each field's distance to it, plus a `sharedWeather` pair read using the published correlation scale. The engine values exist (`weather.ts:330-360,866-900`, `calibrated-weather.ts:256-264`); the projection is the work.
- Add `isWetDay`, the run band and the per-day uncertainty to `WeatherDayView` (`protocol.ts:1152-1161`) if the map is to show a storm day in the 7-day list.
- Expose a bounded per-storm history per field (day, mm, cell intensity) for the exposure panel; today only 24h/48h/season totals are persisted (`field-state.ts:270-271`).
- Keep the correlation labelled with its scale and the distance it used, and keep `redactSeeds` unchanged (`observation.ts:69`); the cell geometry is seed-derived but the seed itself stays hidden.

## Accessibility

- Keyboard path: Field desk -> Map -> view switch -> pin list -> gauge card -> compare, with focus order following the field list rather than map position.
- The storm core and fade edge use pattern as well as colour; pins carry names, not only icons.
- Distances in km with one decimal; rain in mm; the correlation chip always names its scale.
- Reduced motion: the storm overlay is static per day with a direction arrow; pans are instant.
- The map always has a list view with the same data.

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
- **Trust risk:** a correlation number can look precise - prevention: label it an estimate with its scale and the distance it used.

## Emotional experience and pacing

- **Before:** curiosity and a little unease as the cell forms.
- **During:** engagement while reading the footprint and comparing fields.
- **After:** relief that the spread hedged, or an honest lesson that this storm hit the whole cluster.
- **Peak and ending:** the peak is the storm landing and the per-field table resolving; the ending is the exposure panel across the season. Remove the sense that weather is arbitrary: every field's number is attributed.

## Juice and feedback moments

- **Storm crosses the farm** (level 2): the footprint sweeps the Country map and each pin's gauge ticks to its settled mm as it is passed; reduced motion: pins update in distance order with no sweep; sound: a rain swell that fades with distance, opt-in.
- **Layout comparison settles** (level 2): the grouping highlights animate to their result and the closer cluster is badge-marked; reduced motion: final highlights; sound: none.
- **Season exposure panel** (level 3, season milestone): per-field dot clusters settle with the farm mean line; reduced motion: final plot; sound: a short wind bed, opt-in.

## Open questions

- What ring spacing makes correlation legible without turning the map into a diagram?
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

## Core dependencies (out of scope)

- The convective cell draw, distance decay, correlation scale and per-field weather resolution are engine systems; the UI displays their output.
- Field locations and zone assignment come from the engine's field identity.
- The correlated flood/dry risk estimator for layout comparison and per-field yield settlement remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The map is not a map.** `FarmBoard` is an acre-weighted treemap with a terminal-style header (`farm-board.tsx:120-190`); position, bearing, zone and adjacency - the things shared weather depends on - are absent even though the engine knows each field's coordinates.
  - **One farm, one sky.** The HUD prints a single high/low/rain line (`farm-summary.tsx:83-89`); per-field differences exist in the payload but never appear side by side.
  - **No storm event.** The convective cell and the decay are engine-only; the journal never says which fields a cell crossed.
  - **No comparison surface.** There is no pair view, no distance ring and no shared-weather label; the correlation function is unpublished to the UI.
  - **No diversification reasoning.** The player cannot test a layout, and there is no risk estimator for flood or dry spells.
  - **No exposure history.** Season rain per field is one scalar; the recap plots nothing.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
