# Cell weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/03-cell-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a field-level weather line sits in the Guided HUD (`farm-summary.tsx:83-89`) and Manual gets a seven-day weather card (`weather-card.tsx`), but per-cell rain, temperature and hail exist only inside the engine tick (`weather-field.ts:216-361`, `grid-tick.ts:646-736`) and are never published, so there is no Weather layer, cell inspector, hail swath card, LOD notice or Weather evidence card.

## What the prompt asks for

- Per-cell rain, temperature and hail readable under Realism, with any map-detail downgrade shown before the player acts.
- Repetition: the same seed and day produce the same weather deltas, so yesterday's plan still holds.
- Rain refills moisture in the cells it hits, and the field card shows that change.
- Temperature delta feeds crop heat and quality rather than sitting in a side panel.
- The hail band is a contiguous swath that debits physical quality on the cells it crosses.
- Values come from the live tick; a helper that nothing consumes is marked unavailable, not shown as real.
- When grid weather is off, the layer says so and shows the whole-field weather that is available.
- A season report with pass, fail or unavailable for each part of the weather path.
- Farm-map Weather layer, field-card weather row, morning briefing, spray drift card, LOD downgrade notice and Weather evidence card.
- A cell inspector with mm, degrees, hail exposure and a "from the live tick" source label on every value.
- A hail swath card with band shape, affected acres, crossed cells and the quality debit once it lands.
- A drift card whose "estimate" label becomes "actual" after the spray.
- A determinism chip that confirms two reads match.
- An unavailable card under a non-grid season; an LOD notice with a link to raise detail on a smaller field.
- Before commitment: "Hail band is two hours out; spraying now risks drift into Zone C."
- After commitment: "Day 143: 6 mm rain on 42 cells; hail hit 9 cells; quality -1.4."
- Never fill an unwired helper with a plausible number; forecasts are styled differently from observations.
- Progression: whole-field weather card → Weather layer and cell inspector → hail tracking, drift planning, day comparison and evidence.
- Recovery for unavailable detail, a changed band, grid weather off, and two disagreeing reads at the same seed and day.
- A crew that will not spray in high wind unless the player overrides, with the drift estimate shown first, and automation that never hides a hail warning.
- Accessibility: pattern, icon and text; keyboard-navigable grid with a table twin; mm/degrees/acres; reduced motion; a first-use explanation of drift.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field weather read | partial | partial | no | HUD one-liner (`farm-summary.tsx:83-89`, `view-model.ts:252-279`); 7-day card in Manual (`weather-card.tsx:71-150`) |
| Weather layer with rain/temp/hail overlays | no | no | no | The farm map has no layers (`farm-board.tsx:118-235`) |
| Inspect a cell | no | partial | partial | `get_grid_status` returns per-field moisture means but no weather (`grid.ts:97-130`) |
| Hail band tracking | no | no | no | `hailSwathForDay` exists (`weather-field.ts:156-215`) but no observation field carries it |
| Drift planning | partial | partial | partial | Spray can refuse on drift risk (`field-work.ts:391-415`); `sprayStop.driftDecision` is published (`observe.ts:1219-1235`) but no drift card renders it |
| Compare two days | no | partial | no | Manual weather card lists seven days (`weather-card.tsx:116-134`); no side-by-side or same-seed check |
| Determinism chip | no | no | no | Weather is seeded (`dailyWeather`, `observe.ts:532`); no UI compares two reads |
| Ruleset / unavailable card | no | no | no | No notice exists; the HUD says "Standard · scored" (`farm-summary.tsx:39`) regardless of the real ruleset |
| LOD downgrade notice | partial | partial | partial | `GRID_LOD_DOWNGRADE` notice (`grid-tick.ts:1174-1198`, `lod.ts:71-81`) reaches the alerts tab as plain text (`observe-views.ts:4527-4578`) |
| Weather evidence card | no | no | no | No weather section in the season recap (`season-recap.ts:295-303`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- Per-cell weather is engine-only. `cellDelta` and `cellWeatherInputs` are consumed by the grid tick (`grid-tick.ts:646-736`) but never exposed through `FieldObservation` (`observe.ts:942-1233`) or `get_grid_status`.
- `standardCellWeatherFor` is recorded as `advisory-no-caller` in the authority map (`authority-map.ts:111-118`). The UI should show it as unavailable, yet no UI mentions it at all.
- The Guided HUD weather is one sentence with no forecast band, no work-window status and no source label; the richer `WeatherView.today` (`protocol.ts:1152-1166`) is only rendered in Manual.
- The hail swath has no surface. The engine draws the band per cell; the player sees hail only indirectly through later quality.
- The LOD downgrade is a code-shaped alert, not a notice with the detail ladder, the affected field and a route to a smaller field.
- No cell inspector or table twin exists, and the map cannot zoom.
- Two reads at the same seed and day cannot be compared anywhere.
- The season recap has no weather rows, so a pass, fail or unavailable verdict has nowhere to live.

## Proposed UX

- **Weather layer.** A layer toggle above the farm map: rain drawn as drops inside cells, temperature as a warm/cool tint with a legend in degrees, hail as a white hatch. The legend lists mm, degrees and acres; a source chip says "live tick" or "forecast".
- **Cell inspector.** Clicking a cell opens a narrow panel: moisture (mm), temperature (C), hail exposure (0-1 as a word plus a number), wind, and one source line per value ("from the live tick", "engine forecast - estimate"). A "Table view" button lists the same values for screen readers.
- **Hail swath card.** In the morning briefing: the band shape (a small SVG), affected acres, cells crossed, and "quality debit: estimated -1.4, settles tonight" that becomes settled after Night.
- **Drift card in the spray dialog.** Direction arrow, estimated exposure, and a sentence tying it to the wind. After the pass it swaps to "actual" cells with a different border style, never a different number style.
- **Determinism chip.** "Same seed and day gives the same weather" with a check when two reads match, and a "differ - file a finding" state when they do not.
- **LOD notice.** "Map detail reduced to 5 m - cell weather is smoothed" with the field, the memory cap and a link to raise detail on a smaller field. Replaces the raw code alert.
- **Unavailable card.** When grid weather is not simulated: the reason and the whole-field weather that is available, never a fake grid.
- **Weather evidence card.** In the season recap: seeded delta, live wiring, thermal, hail, crop and spray outcome, settlement, each pass / fail / unavailable with a reason and an evidence link.

Primary flow: morning briefing → Weather layer → inspect a wet cell and a dry cell → open the spray dialog with the drift card → decide to wait or spray → after the day, read the hail receipt and the field-card thermal note → open the evidence card at season end.

## Data and server needs

- Publish a per-field weather summary in `FieldObservation`: rain cells, mm range, temperature delta range, hail swath geometry (centre, half-width, peak, cells) and a source label. The engine computes all of it (`weather-field.ts:66-111`, `:156-215`).
- Expose a deterministic re-read: field id and day enough to request the same weather again, without revealing the seed when `blindSeed` is set (`manager.ts:1232` stores `seedVisible`).
- Carry `GRID_LOD_DOWNGRADE` metadata (field, from/to cellM, memory cap) into a typed alert instead of a bare message (`grid-tick.ts:1186-1190`).
- Add a `WeatherEvidenceView` to the report contract and a section in `SeasonRecap` (`season-recap.ts:19-40`).
- Wire `standardCellWeatherFor`'s status into the observation as an `unavailable` source, honestly (`authority-map.ts:111-118`), or do not mention it at all.
- Redaction must keep the weather summary and drop nothing but the seed itself (`redact.ts:21-40`).

## Accessibility

- Weather uses pattern, icon and text - drops for rain, a hatch for hail, a warm band with a degree label - never color alone.
- The cell grid is arrow-key navigable, and the table view carries the same values with captions and header cells.
- Units are mm, C and acres; forecasts carry a dotted underline and the word "estimate", observations carry "live".
- Reduced motion removes falling rain and marching hail; the static layer keeps the same meaning, following `global.css:216-219`.
- The hail band card has a text description ("band 300 m wide, crossing 9 cells in the north half").
- "Drift" is explained on first use as "spray carried by the wind".

## Player mental model and learnability

- **Prerequisites:** the student knows weather varies across a farm and that wind carries spray.
- **Likely misconception:** "It rained at the farmhouse, so the field is wet." The field card must separate rainfall from the moisture profile, and the inspector must show both.
- **First success:** opening the Weather layer and finding a dry cell worth spraying.
- **Teaching order:** whole-field weather → the cell layer → the hail band → drift → the evidence card.
- **Safe practice:** a practice season where forecasts are estimates and no spray is committed until confirm.

## Usability risks

- **The forecast is read as settled** - prevention: dotted styling and an "estimate" label; recovery: the receipt compares forecast against actual.
- **An LOD downgrade hides a cell** - prevention: a banner before the day runs and a "smoothed" label on the layer; recovery: raise detail on a smaller field.
- **Trust risk: the layer shows values from a helper the tick never uses** - prevention: every value names its source; recovery: unwired sources are marked unavailable in the evidence card.

## Emotional experience and pacing

- **Before:** anticipation of the sky.
- **During:** watchfulness - planning around a moving band.
- **After:** relief when the plan avoids hail; humility when it does not.
- **Peak and ending:** the hail band crossing the map with its quality receipt is the peak; the ending is a season of weather the player can explain. Remove the feeling that weather is random noise.

## Juice and feedback moments

- **Rain crosses** (level 2): drops sweep the wet cells; reduced motion: static tint; sound: soft rain, opt-in.
- **Hail lands** (level 3): the hatch marches across and the damage count ticks up to the settled value; reduced motion: static band and count; sound: muffled taps, opt-in.
- **Determinism check** (level 1): a small matching fingerprint appears beside both reads; reduced motion: static check; sound: none.

## Open questions

- Should students see raw mm and degrees, or only "wet", "dry" and "hot" first?
- Is the hail band better as a forecast or as a surprise with a clear receipt?
- How much weather history should the map keep before it stops teaching?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The same seed and day show the same weather values on re-read.
- [ ] The Weather layer distinguishes a forecast from an observation.
- [ ] Hail shows a contiguous band and a quality debit on the cells it hits.
- [ ] When the grid is not simulated, the weather layer is unavailable with a reason, never a fake grid.
- [ ] Every weather value names its source, and an unwired source is marked unavailable.
- [ ] A map-detail downgrade is visible before the player acts.

## Core dependencies (out of scope)

- Per-cell weather generation, the hail swath and the grid tick are engine-owned (`weather-field.ts`, `grid-tick.ts`).
- The wiring status of the exported weather-inputs helper is engine-owned; the UI does not simulate it (`authority-map.ts:111-118`).
- Crop and spray responses to weather are engine-owned; the UI displays the outcome.
- Durable per-day weather snapshots are needed before history comparison can be more than a same-session check.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - Per-cell weather is engine-only. `cellDelta` and `cellWeatherInputs` are consumed by the grid tick (`grid-tick.ts:646-736`) but never exposed through `FieldObservation` (`observe.ts:942-1233`) or `get_grid_status`.
  - `standardCellWeatherFor` is recorded as `advisory-no-caller` in the authority map (`authority-map.ts:111-118`). The UI should show it as unavailable, yet no UI mentions it at all.
  - The Guided HUD weather is one sentence with no forecast band, no work-window status and no source label; the richer `WeatherView.today` (`protocol.ts:1152-1166`) is only rendered in Manual.
  - The hail swath has no surface. The engine draws the band per cell; the player sees hail only indirectly through later quality.
  - The LOD downgrade is a code-shaped alert, not a notice with the detail ladder, the affected field and a route to a smaller field.
  - No cell inspector or table twin exists, and the map cannot zoom.
  - Two reads at the same seed and day cannot be compared anywhere.
  - The season recap has no weather rows, so a pass, fail or unavailable verdict has nowhere to live.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
