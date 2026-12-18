# Spatial-convective-rain farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/05-spatial-convective-rain-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a spatial experience. The current dashboard has no spatial farm map: `FarmBoard` is a responsive card grid with procedural CSS micro-visuals, field/herd/building cards and a text inspector, explicitly "not an illustrated map" (`src/_astro/src/components/game/farm-board.tsx:475-579`). Field position, zones, distance rings, a convective cell footprint and a distance-decayed per-field rain gauge are all absent. The nearest evidence is per-field microclimate (relative elevation, frost pocket, drydown, `hailRiskMultiplier`) and season rain against a regional normal on the Field environment board (`src/_astro/src/components/game/field-desk.tsx:1034-1064,1285-1295`), plus farm-level 24/48 h rain chips (`src/_astro/src/game/crop-plan.ts:78-90`) and a farm-level 7-day outlook (`src/_astro/src/components/game/weather-strip.tsx:172-184`). The player cannot see one storm hit one field and miss another, so the central learning goal — explaining correlation by distance — has no surface on which to land.

## What the prompt asks for

- A farm map with field positions, zones and inter-field distances.
- A convective storm drawn as a footprint with a solid core and dashed, distance-decayed edge.
- Per-field rain gauges and soil moisture, comparable with neighbours.
- A compare card for two fields: distance, shared zone, and correlation when published.
- A diversification planner comparing spread and concentrated layouts on the same storm history, with correlated flood and dry risk.
- A journal line naming per-field millimetres and which fields flooded together.
- A season exposure panel showing per-field rain as dot clusters, not one farm average.
- Honest uncertainty: footprint is an estimate, correlation carries its scale and distance, missing gauge reads "no reading".
- Accessibility: list view equivalent, named pins, km/mm units, reduced-motion static overlay, 360 px fallback.
- Manual climate/field forms and an AI cockpit view of spatial calls and rejections.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable only via a generic card, chip or log; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field positions and zones | no | partial | partial | `src/_astro/src/components/game/farm-board.tsx:475-579` is a card grid; `FieldTile` carries id/label/crop/stage/acres/risk only (`src/_astro/src/game/view-model.ts:61-71,163-221`). `GridTelemetryBoard` shows layer cells, not a field map (`src/_astro/src/components/game/grid-telemetry.tsx:229-253`). |
| Distance between fields | no | no | no | No distance or ring-spacing projection is read in the frontend; `fieldEnvironmentRows` reads elevation/frost/drydown/hail only (`src/_astro/src/components/game/field-desk.tsx:1088-1103`). |
| Storm footprint with fade edge | no | partial | partial | `WeatherStrip` shows regime, wet/dry streak and `p(wet tomorrow)` (`src/_astro/src/components/game/weather-strip.tsx:106-122`) but no cell centre, radius or track. |
| Per-field rain gauge | partial | partial | partial | 24 h/48 h rain chips only when 24 h > 0 (`src/_astro/src/game/crop-plan.ts:78-90`); `seasonPrecipMm` per field (`src/_astro/src/components/game/field-desk.tsx:1149-1151,1270-1284`). |
| Per-field soil moisture | partial | partial | partial | `soilWaterMm` gauge with wilting point/field capacity markers (`src/_astro/src/components/game/field-desk.tsx:1128-1136,1233-1257`); no neighbour comparison. |
| Correlation between two fields | no | no | no | No correlation member exists in any frontend view; `input-plan.ts:13` filters "factor/mult/share" keys generically but never publishes a correlation. |
| Diversification planner | no | no | no | No layout comparison surface; plan tools are `src/_astro/src/game/plan.ts`, `src/_astro/src/components/game/plan-tray.tsx` (a chore list, not a map). |
| Correlated flood/dry risk bars | no | no | no | `ResponseRecap` is an advisory score /100 with no cash (`src/_astro/src/components/game/disaster-desk.tsx:158-224`); `droughtBand` is a client heuristic (`src/_astro/src/game/water-plan.ts:899-926`). |
| Journal with per-field mm and shared cell | no | partial | partial | Journal grouping exists (`src/_astro/src/components/game/journal-panel.tsx`), but weather journal copy is not field-linked; `season-recap.ts:393-427` reports farm max rain. |
| Season exposure panel | no | partial | partial | `weatherRows` uses `Math.max(...rain)` across fields — a single farm number (`src/_astro/src/game/season-recap.ts:393-427`). |
| Missing gauge / unpublished correlation | partial | partial | partial | `NotPublished` and `MetricGauge` support honest absence (`src/_astro/src/components/common/game-ui.tsx:138-219`); the field board says "Soil water not published." (`src/_astro/src/components/game/field-desk.tsx:1233-1235`), but no gauge/correlation state exists to mark. |
| Units km/mm and estimates | partial | partial | partial | Weather cells label mm and `est.`/settled (`src/_astro/src/components/game/weather-strip.tsx:43-66`); no distance unit anywhere. |
| List view equivalent | partial | n/a | n/a | The farm board has a text inspector (`src/_astro/src/components/game/farm-board.tsx:573-578`), not a data-equivalent field list with rain. |
| Named fields | partial | partial | partial | `FieldTile.label` exists but falls back to raw id (`src/_astro/src/game/view-model.ts:212-214`); environment rows use `font-mono` ids (`src/_astro/src/components/game/field-desk.tsx:1219`). |

## Gaps

- **There is no spatial canvas to overlay.** `FarmBoard` renders cards in a CSS grid (`src/_astro/src/components/game/farm-board.tsx:529-572`); no coordinates, zones or rings are available to the client, so a storm or swath cannot be drawn.
- **No cell and no correlation projection.** `WeatherView` exposes today's forecast band, heat dome, spike, smoke, lightning and work windows (`src/_astro/src/components/game/weather-strip.tsx:83-101`) but no convective cell; no frontend view reads a correlation value.
- **The farm-level average hides divergence.** `season-recap.ts:411` deliberately takes the maximum season rain across fields and labels it "Realized on the fields", so a dry field is invisible in the recap.
- **No field comparison control.** The field board is a set of independent per-field sections (`src/_astro/src/components/game/field-desk.tsx:1211-1216`) with no "compare two fields" affordance or shared-weather chip.
- **Risk is presented as multipliers, not exposure.** `hailRiskMultiplier` and `drydownRatePctPerDay` appear as raw numbers in one line (`src/_astro/src/components/game/field-desk.tsx:1288-1294`) with no explanation or plan consequence.
- **Work windows are today-only.** The weather strip explicitly says "Today only - the engine publishes no future-day verdict" (`src/_astro/src/components/game/weather-strip.tsx:163-169`), so a work order cannot show a weather dependency beyond today.
- **Raw ids on the player surface.** Card grid and environment board use monospace ids (`src/_astro/src/components/game/farm-board.tsx:536-542`; `field-desk.tsx:1219`).
- **Buttons below 44 px.** `button.tsx:21-31` defines 24/28/32/36 px sizes; no 44 px variant exists.

## Proposed UX

- **Add a spatial view to the existing Field desk, not a new desk.** A toggle `Map / List` on the Field environment board. The map is an illustrated yard with field cards placed by engine coordinates; the list is the same data in table form. Until coordinates are published, the list is the default and the map is labelled "positions not published" rather than drawn approximately.
- **Storm footprint card above the map.** A calm card: `Cell centre · radius · estimated track`, a solid core with a dashed "estimated edge", and a table of fields sorted by distance with `Home 19 mm · Mill 12 mm · River 2 mm`. The dashed edge is described in text, and the whole card carries an "estimate" tag.
- **Field gauge card.** Selecting a pin or list row opens a card with this field's rain, its nearest neighbour's rain and the difference, plus a `shared weather` chip only when a correlation is published. The chip always names its scale and the distance used; otherwise "correlation not published".
- **Diversification planner as a comparison, not a tool.** Two mini-maps side by side (current spread vs concentrated alternative) with two labelled risk bars per layout — *correlated flood* and *dry spell* — and a persistent sentence: `Spread hedged flood risk, raised dry risk`. No recommendation button; the player chooses. Ends on a receipt that stays until the layout changes.
- **Exposure panel in the season recap.** Replace the farm maximum with per-field dot clusters and a labelled farm mean line (`src/_astro/src/game/season-recap.ts:393-427` is the hook).
- **Journal and queue.** A storm line names each field's mm and which fields flooded together; work orders that depend on weather show "today only" with a link to the 7-day estimate strip, never a fabricated future verdict.
- **Empty state:** `No storm has crossed the farm yet. The map fills in as weather moves.` with a link to the weather strip.
- **Primary flow:** Field desk → Map/List → notice cell forming → open footprint → inspect two field gauges → compare layouts → read receipt → review exposure at season end.
- **Reused building blocks and mode treatment:** the farm map and its text-list equivalent, the weather strip for the storm outlook, `MetricGauge` for each field gauge, `NotPublished` for an absent correlation, the plan queue for weather-dependent work orders, the crew panel grouped by zone, the journal/inbox for the per-field storm line, Records for past footprints and the season recap for exposure. Guided Farm gets the map/planner flow at level 2; Manual exposes field and zone pickers with the correlation readout through field-status and climate schema forms at level 1; the AI cockpit shows the spatial weather calls, per-field values and rejected codes in its log/timeline (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions never move a field on the player's behalf.

## Data and server needs

- Publish per-field coordinates, zone id and a canonical display name in the field observation (`src/_elysia/app/src/sessions/observation.ts` assembles the observation from engine projections at `:17-77`); `view-model.ts:163-221` can then build a real `FieldTile` instead of falling back to an id.
- Publish a convective-cell projection: centre, radius, track estimate, fade band, and per-field received mm with distance from centre and an `estimate` flag. Do not derive decay in the client.
- Publish a correlation table keyed by field pair with scale, distance used and `published`/`notPublished` status. Keep absent values absent, not zero.
- Publish a diversification comparison with correlated flood and dry risk per layout, labelled with the estimator name.
- Give whole-field harvest lots a field link so the exposure panel can reconcile per-field rain with yield (`season-recap.ts:393-427` currently reads only field totals).
- Keep seed/provenance redaction: `previewDetails` drops `/seed/i` keys (`src/_elysia/app/src/sessions/preview-details.ts:8,30`); coordinates are not sensitive but display names must not be raw ids.

## Accessibility

- Keyboard path: Field desk → Map/List toggle → field list row → gauge card → planner → receipt; focus follows list order, not visual map position.
- The map needs a text list with identical data (field name, acres, mm, zone); intensity/saturation never colour-only — pattern + label.
- Pins named `Home field, 120 acres, 19 mm`; the estimated edge described as "estimated edge" in text.
- Units: km with one decimal, mm, correlation chip names its scale; tabular figures.
- Reduced motion: the overlay is static per day with a direction arrow; map pans instant (`prefers-reduced-motion` and `data-motion='reduced'` are honoured at `src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: default to list view; mini-maps stack; 44 px pins/rows — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the planner open; scan `<progress>`/`role="img"` strips and the new list/map toggle.

## Player mental model and learnability

- **Prerequisites:** weather varies over space; fields differ in soil and drainage.
- **Likely misconception:** one farm has one weather. The footprint table sorted by distance, with two fields receiving different mm, breaks the "one sky" assumption with evidence.
- **First success:** finding two fields with very different rain from one storm and seeing their distance explain it.
- **Teaching order:** field positions → per-field gauges → footprint → shared-weather compare → planner → recap. The glossary has GDD and Vernalization (`src/_astro/src/game/glossary.ts:44-58`) but no spatial terms; add footprint, correlation and exposure.
- **Safe practice:** Practice mode with a fixed seed; layout tests are comparisons and never move a field.

## Usability risks

- **Diversification assumed to always help** - prevention: show both flood and dry risk; recovery: the exposure panel reports the season's actual result.
- **Correlation read as causation** - prevention: say "shared weather, distance-decayed", not "one field flooded the other"; recovery: the footprint shows the cell.
- **A farm average hides a dry field** - prevention: plot every field in the recap; recovery: the gauge card drills into one.
- **Trust risk: a correlation number looks precise** - prevention: label it an estimate with scale and distance; recovery: the footprint table shows the per-field mm behind it.
- **A missing gauge read as dry** - prevention: "no reading yet", never 0 mm; recovery: list the last reading date.
- **A field average presented where no map exists** - prevention: the current farm-max rain line is labelled "Realized on the fields" but is not per-field (`src/_astro/src/game/season-recap.ts:411`); replace it with per-field dots or label it explicitly as a farm maximum.

## Emotional experience and pacing

- **Before:** curiosity and a little unease as the cell forms.
- **During:** engagement reading the footprint and testing layouts.
- **After:** relief if the spread hedged, or an honest lesson if the cell hit the whole cluster.
- **Peak and ending:** the storm landing with the per-field table resolving; the ending is the exposure panel. Remove the sense that weather is arbitrary: every field's number is attributed.

## Juice and feedback moments

- **Storm crosses the farm** (level 2): the footprint sweeps once and each gauge ticks to its settled mm; reduced motion: pins update in distance order with no sweep; sound: rain swell fading with distance, opt-in.
- **Layout comparison settles** (level 2): the two risk bars animate to their values with the better hedge badge-marked; reduced motion: final bars and badge; sound: none.
- **Season exposure** (level 3, earned at recap): per-field dots settle with the farm mean drawn; reduced motion: final plot; sound: short wind bed, opt-in.
- Decision surfaces stay at level 1 (`src/_astro/src/game/juice.ts:4-16`); no motion over the footprint table while it is being read.

## Open questions

- What distance unit and ring spacing make correlation legible without turning the map into a diagram?
- Should planner risk be a probability, a range, or a plain "hedged / exposed" label?
- Do students read per-field dots better than a table of field averages?
- Can a spatial view be drawn honestly before field coordinates are published, or should the list remain the only surface?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The map shows each field's position, zone and distance before a layout decision.
- [ ] A storm card shows per-field rain sorted by distance from the cell centre.
- [ ] Two neighbouring fields can be compared and their shared-weather state shown.
- [ ] The planner compares spread and concentrated layouts with both flood and dry risk.
- [ ] Unpublished correlation or cell values show an unavailable state, not a guess.
- [ ] No raw tool name, JSON or field id appears; fields are named with hectares.
- [ ] Distance is km with one decimal, rain mm, correlation labelled an estimate with its scale.
- [ ] The comparison persists as a receipt and both risks show before action.
- [ ] At 360 px the list view is default with no overflow, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: two fields under one cell receive different mm sorted by distance, and the list view matches the map.

## Core dependencies (out of scope)

- Convective cell draw, distance decay, correlation scale and per-field weather resolution are engine systems; the UI displays their output.
- Field locations and zone assignment come from engine field identity; the client cannot invent coordinates.
- Per-field yield and settlement from received rain remain engine authority.
- The client `droughtBand` heuristic (`src/_astro/src/game/water-plan.ts:899-926`) must not be presented as a published correlation or a flood/dry risk estimate.
