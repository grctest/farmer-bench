# Cell-weather farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/03-cell-weather-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current dashboard is honest about whole-field weather: the Guided weather strip labels estimates, shows an 80% temperature band, today's work-window verdicts and a 7-day outlook (`src/_astro/src/components/game/weather-strip.tsx:43-68`, `77-191`), while the grid drawer publishes moisture and GDD as bounded layer means with units and a zero-GDD day-close note (`src/_astro/src/components/game/grid-telemetry.tsx:224-234`, `721-842`). There is no per-cell weather layer, no hail swath, no seed/day determinism chip and no "grid weather off in Standard" card. The map shows no weather at all; only the numbers are trustworthy.

## What the prompt asks for

- Per-cell rain, temperature and hail under Realism, with any map-detail downgrade visible before action.
- Same seed and day producing the same weather deltas, so a plan made yesterday still holds.
- Rain refilling moisture in the cells it hits, shown on the field card.
- Temperature delta feeding crop heat and quality rather than sitting in a side panel.
- A contiguous hail swath that debits physical quality on the cells it crosses.
- Values sourced from the live tick; an unwired helper marked unavailable rather than shown as real.
- Under Standard, a grid-weather-off notice with the whole-field weather that is available.
- A morning briefing, cell inspector, hail swath card, drift card, LOD notice and weather evidence card.
- A cell grid navigable by keyboard with an equivalent table for screen readers.
- Units of mm, degrees and acres, with forecasts visually distinct from observations.
- Spray-dialog deal showing drift cells, hail risk and cost before confirm, and a receipt keeping forecast beside actual.
- A season report with pass, fail or unavailable for each part of the weather path.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Whole-field weather with units | yes | yes | no | `src/_astro/src/components/game/weather-strip.tsx:43-68` (°C and mm per day); `src/_astro/src/components/play/weather-card.tsx:92-114` (rain mm, wind m/s, humidity %) |
| Estimate versus settled | yes | partial | no | `weather-strip.tsx:6-7`, `59-65` ("est." with dotted underline vs "settled"); outlook header at `172-175` |
| Uncertainty band | yes | partial | no | `weather-strip.tsx:54-58` engine 80% band, `181-184` caveat for days without one |
| Today's hazards and work windows | yes | partial | no | `weather-strip.tsx:96-101`, `123-151`, `154-170`; cause words at `25-41` |
| No future-day verdict published | yes | no | no | `weather-strip.tsx:163-169` states "Today only — the engine publishes no future-day verdict" |
| Field-level rain and microclimate | yes | partial | no | `src/_astro/src/components/game/field-desk.tsx:1193-1316` (season rain vs regional normal, drydown, hail multiplier, mm units) |
| Grid moisture/GDD as layer means | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:224-234` maps `moistureMm`→mm and `gddAccum`→GDD; rendered with min/mean/max at `961-1062` |
| Per-cell weather layer / cell inspector | no | no | no | `src/_elysia/app/src/protocol.ts:4169-4172` publishes field-wide layer means and bounded ranges "Never per-cell"; the farm map is field cards (`farm-board.tsx:128-176`) |
| Hail swath with contiguous cells | no | no | no | Only a per-field `hailRiskMultiplier` (`field-desk.tsx:1100`, `1292-1293`); no geometry in `src/_elysia/app/src/protocol.ts:4120-4173` |
| Zero-GDD / thermal fallback note | yes | no | no | `grid-telemetry.tsx:745-757` prints the "No growing degree days today" sentence; type at `src/_elysia/app/src/protocol.ts:4105-4113` |
| LOD downgrade notice | partial | partial | no | `grid-telemetry.tsx:486-498` lists a degraded field with reason and phase; it is a badge in the grid drawer, not a morning-briefing banner |
| Ruleset gate ("grid weather off in Standard") | no | no | no | No weather/ruleset disabled copy; ruleset is only an id label (`src/_astro/src/components/game/farm-summary.tsx:273-277`) |
| Determinism / same-seed chip | no | no | no | No determinism UI in `src/_astro/src/islands/CompareScreen.tsx:136-149` or the weather components |
| Spray drift forecast vs actual | partial | partial | no | Same-day code/risk/tolerance only (`field-desk.tsx:1302-1316`); no forecast/actual pair and no spray-dialog drift card |
| Season weather evidence | partial | no | no | `src/_astro/src/game/season-recap.ts:389-448` has Season rain, Gap to regional normal, Regime and Heat dome; no seeded-delta, hail or cell-weather rows |

## Gaps

- **No cell-weather map layer.** The server deliberately publishes only field-wide means and bounded ranges (`src/_elysia/app/src/protocol.ts:4169-4172`), and the Guided farm map is a card board with field selection (`src/_astro/src/components/game/farm-board.tsx:128-176`). The fantasy of a rain cell crossing three rows has no surface.
- **No hail swath.** The only hail value is a scalar multiplier on the field microclimate board (`src/_astro/src/components/game/field-desk.tsx:1100`, `1292-1293`); no cells, acres or quality debit by cell are published.
- **Forecast styling is present but no forecast/actual pair.** The strip distinguishes estimate from settled (`weather-strip.tsx:59-65`) but the spray drift surface is a same-day status (`field-desk.tsx:1302-1316`), not a forecast kept beside an actual in a receipt.
- **No determinism affordance.** Two reads at the same seed and day cannot be compared in the UI; `CompareScreen.tsx:136-149` compares ruleset labels, not weather values or fingerprints.
- **No Standard "off" state.** Nothing explains that grid weather is not simulated under Standard; the ruleset is shown as a bare id (`farm-summary.tsx:273-277`), and the grid layer simply says "not settled" or "not published" (`grid-telemetry.tsx:443-445`, `524-527`).
- **Unwired helper status is not visible as such.** The layer inventory marks layers "seed only" versus "advanced" (`grid-telemetry.tsx:1021-1025`), which is a different concept from a weather helper the tick never consumes; a player could read a "seed only" mean as live weather.
- **Temperature feeds no visible quality story.** GDD appears as a layer mean and in the day-close note (`grid-telemetry.tsx:745-757`), but there is no field card line connecting today's heat to crop quality.
- **LOD notice lives in a drawer.** The downgrade list at `grid-telemetry.tsx:486-498` is one level down in the Field desk, not embedded in what the player reads in the morning.

## Proposed UX

- **Morning briefing:** add a one-line weather summary above the farm board — "Rain 6 mm over 3 cells · hail band north · map detail 5 m". Reuse the weather strip's estimate vocabulary and units (`weather-strip.tsx:43-68`) and the existing degraded-field line (`grid-telemetry.tsx:486-498`) so the downgrade is announced before acting.
- **Weather layer on the farm map:** rain as drops, a warm band, hail as a white hatch, with a legend carrying mm, degrees and acres. When the engine publishes only field-level values, show a single field-wide card and say "Cell weather not simulated in Standard seasons" — never a fake grid.
- **Cell inspector:** if per-cell data is published, a keyboard-navigable grid with an equivalent table listing moisture in mm, temperature, hail exposure and the source of each value ("from the live tick"). If not published, show "Cell values unavailable at this detail" and offer whole-field values.
- **Hail swath card:** band shape, affected acres, crossed cells and the quality debit once it lands, labelled estimate before close and actual after.
- **Drift card in the spray dialog:** direction, estimated exposure, cells it may reach and hail risk beside cost; keep the forecast beside the actual in the in-dialog receipt (reuse `src/_astro/src/components/game/action-dialog.tsx:1061-1129`).
- **Determinism chip:** two read pickers listing closed days by date, a "same seed and day" check and a copyable short fingerprint; only show a match when both values were actually published, never when one is missing.
- **Unavailable card:** under Standard, "Grid weather is not simulated in Standard seasons" followed by the whole-field weather that is available; gate the layer with a visible reason rather than a silent empty state.
- **Evidence card:** add seeded delta, live wiring, thermal, hail, crop and spray rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`), using real pass/fail/unavailable states instead of only `reported`/`not reported` (`src/_astro/src/game/season-recap.ts:11-23`).

## Data and server needs

- Publish per-cell rain, temperature and hail for Realism, each with an explicit source string and units; the current `SpatialFieldView` carries only field-wide `layerMeans`/`layerRanges` (`src/_elysia/app/src/protocol.ts:4169-4172`).
- Publish the hail swath geometry (cells, acres) and the quality debit per crossed cell; today only a scalar `hailRiskMultiplier` exists in the field projection.
- Publish the wiring status of the exported weather-inputs helper as a first-class flag; the layer `status` field (`advanced`/`seed only`) is not that concept (`src/_elysia/app/src/protocol.ts:4063-4077`).
- Publish a ruleset gate for cell weather so the UI can disable the layer with a reason rather than infer it from an id.
- Publish a weather-delta fingerprint or a deterministic read pair so the determinism chip can compare published values; `CompareScreen.tsx` currently has no such value.
- Publish drift as forecast and actual per spray order, not just a same-day code/risk/tolerance (`src/_astro/src/components/game/field-desk.tsx:1104-1124`).
- No private data is involved; fingerprints are short, copyable and expanded only in a details disclosure.

## Accessibility

- Rain, hail and warm band use icon and text with colour, never colour alone; the existing weather card glyphs are a starting point (`src/_astro/src/components/play/weather-card.tsx:24-70`).
- The cell grid is keyboard-navigable with arrows and has a table view listing the same values; no such grid exists today, so this is net-new.
- Units are mm, degrees and acres; forecasts are visually distinct, matching the dotted "est." treatment (`weather-strip.tsx:59-65`).
- Reduced motion removes falling rain and marching hail; the static layer carries the same meaning. Existing `prefers-reduced-motion` handling is in `src/_astro/src/styles/global.css:216-235`.
- "Drift" gets a first-use definition ("spray carried by the wind") linked from the spray dialog; "setback" already has a glossary entry (`src/_astro/src/game/glossary.ts:587-593`).
- At 360 px the legend, inspector and drift card stack with no horizontal overflow; current grid tables scroll (`grid-telemetry.tsx:377`), so the new views need their own reflow.
- Axe-clean with the layer open; overlay accessible names match legend words ("hail", "rain", "warm"), never a raw layer id — `layerUnit`/`layerGroups` currently show raw engine names (`grid-telemetry.tsx:224-282`).

## Player mental model and learnability

- **Prerequisites:** the student knows weather varies across a field and that wind carries spray.
- **Likely misconception:** "It rained at the farmhouse, so the field is wet." The field card already separates rainfall from soil water (`field-desk.tsx:1193-1264`); the cell inspector must show rainfall and the moisture profile side by side.
- **First success:** opening the Weather layer and finding one dry cell worth spraying, with its source labelled.
- **Teaching order:** whole-field weather, the cell layer, the hail band, drift, the evidence card.
- **Safe practice:** a practice season where forecasts stay labelled estimates and nothing sprays until Confirm; the practice/scored badge exists (`session-list.tsx:52-56`).

## Usability risks

- **The forecast is read as settled** - prevention: dotted styling and an "estimate" label as in `weather-strip.tsx:59-65`; recovery: the receipt compares forecast against actual.
- **An LOD downgrade hides a cell** - prevention: a briefing banner and a "smoothed" label on every value at reduced detail; recovery: raise detail or open the inspector.
- **Trust risk: the layer shows values from a helper the tick never uses** - prevention: every value names its source, and unwired sources are marked unavailable in the evidence card; recovery: re-read after the day closes.
- **The hail band is read as one row** - prevention: the band card shows affected acres and cells; recovery: the cell inspector.
- **A dry-looking cell is actually wet because the layer is smoothed** - prevention: the "smoothed" badge persists from briefing to map; recovery: raise detail.
- **The detail selector silently changes the numbers** - prevention: the selected rung and its cell size stay visible beside the layer; recovery: compare both days at the same rung.

## Emotional experience and pacing

- **Before:** anticipation of the sky; the player wants to read the day before committing.
- **During:** watchfulness — planning around a moving band, with a calm dialog (level 1).
- **After:** relief when the plan avoids hail; humility when it does not, with an honest receipt.
- **Peak and ending:** the hail band crossing the map with its quality receipt is the peak; the ending is a season of weather you can explain. Remove the feeling that weather is random noise.

## Juice and feedback moments

- **Rain crosses** (level 2): drops sweep the wet cells; reduced motion: static tint; sound: soft rain, opt-in.
- **Hail lands** (level 3): the hatch marches across and the damage count ticks; reduced motion: static band and final count; sound: muffled taps, opt-in. Keep this rare and earned, never on routine days.
- **Determinism check** (level 1): a small matching fingerprint appears beside both reads; reduced motion: static check; sound: none.

## Open questions

- Should students see raw mm and degrees first, or only "wet", "dry" and "hot" with numbers on demand?
- Is the hail band better as a forecast or as a surprise with a clear receipt?
- How much weather history should the map keep before it becomes clutter?
- Can the engine publish a cell-weather source string, or must the UI mark unwired values unavailable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Two reads at the same seed and day show the same weather values, or say unavailable.
- [ ] The Weather layer distinguishes a forecast from an observation.
- [ ] Hail shows a contiguous band and a quality debit on the cells it hits.
- [ ] Under Standard the grid layer is unavailable with a reason, never a fake grid.
- [ ] Every weather value names its source, and an unwired source is marked unavailable.
- [ ] A map-detail downgrade is visible before the player acts.
- [ ] Every number is bounded and unit-labelled (mm, degrees, acres), with a visible detail selector value and default.
- [ ] The spray deal (drift cells, hail risk, cost) is visible before commit, and the result ends in a receipt keeping forecast beside actual.
- [ ] No layer id, helper name or raw enum appears on the map; "unavailable" replaces any value the tick does not publish.
- [ ] At 360 px there is no horizontal overflow, overlay controls are 44 px and axe is clean with the layer open.
- [ ] A test names the behaviour: two reads at the same seed and day produce identical layer values and the determinism chip shows a match.

## Core dependencies (out of scope)

- Per-cell weather generation, the hail swath and the grid tick are engine-owned; the UI does not simulate them.
- The wiring status of the exported weather-inputs helper is engine-owned; the UI only displays a published status.
- Crop and spray responses to weather are engine-owned; the UI displays the outcome and never recomputes it.
