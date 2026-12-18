# Field zones - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/land-07-field-zones.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - zones are real in the engine (1-6 bounded layouts, per-zone soil, per-zone commits, zone-scoped plant/spray/harvest, four-season zone histories) and the dashboard reads them in a Zone board, a strip overlay and grid telemetry, but there is still no way to create or edit zones from the UI (`define_management_zones` has a hand-written schema, yet the generic form drops its plan and samples arrays), no yield-potential band, no zone picker, no rollup that names a lagging zone, and no per-zone history on any player surface. What moved since the previous report: the refusal codes `ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED` and `ZONE_NOT_FOUND` now have plain-language copy, and `get_zone_alerts` no longer demands a hand-typed zone id (it takes an optional alert-type filter). What has not moved: creation, editing, the band, the picker and the honest rollup.

## What the prompt asks for

- Make zones visible everywhere: on the map, on the field card and in work orders.
- Let the player create zones from soil samples or draw them by hand, bounded to 1-6 zones whose acres add up to the field.
- Show each zone's soil and yield potential in a readable band, not a raw number.
- Allow zone-scoped planting, spraying and harvesting without silently turning into a whole-field order.
- Keep a heterogeneous field honest: the rollup must expose the lagging zone, not average it away.
- Explain blocked zone work in plain language (spray interval, re-entry, plant-back, buffer).
- Persist zones, zone soil and zone history across seasons.
- Guided Farm: a `Zones` tab on every field detail, a zone overlay on the map, a zone briefing card and zone chips on the field card.
- Manual: More Tools > Fields (create, edit, plant/spray/harvest by zone), a zone form with field and zone pickers, Records > Fields.
- AI cockpit: a zone briefing showing each zone's stage, soil and next action, and the model's zone-scoped calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zones visible on the field card and map | partial | partial | partial | `ZoneBoard` renders a 12-column table in the field desk (`field-desk.tsx:726-1032`, mounted at `1427-1431`) and `fieldStripOverlays` draws a proportional strip bar with a text summary (`field-desk.tsx:682-719, 868-955`); the farm board draws fields, herds and buildings but no zone overlay (`farm-board.tsx:480-578`) |
| Create zones from samples or draw by hand | no | no | no | `define_management_zones` has a hand-written schema with nested `plan`/`samples` (`advanced-systems.ts:2658-2717`), but an array whose items are objects maps to no input (`action-catalog.ts:2273-2300`), leaving only the field picker and `maxZones` |
| Edit zones with a live acre counter | no | no | no | No zone editor component exists; the board is read-only and prints acres and weight share per row (`field-desk.tsx:800-856`) |
| Yield potential as a band word | no | no | no | The engine stores and returns `yieldPotentialPct` (`advanced-systems.ts:2689, 2842`; `observability.ts:1345`), but `ZoneRow` does not carry it (`field-desk.tsx:512-537`) |
| Zone-scoped plant/spray/harvest | partial | partial | partial | `zoneId`/`zones[]`/`zoneAcres` are schema args on the work verbs (`field-work.ts:221-281`), and per-zone commit is engine-owned (`crop-zone-commit.ts:1080-1123`); no zone entity option exists, so `zoneId` renders as free text (`entity-options.ts:159-211`) |
| Explicit zone selection, no silent all-zones default | partial | partial | no | Omitting both args keeps the whole-field path (`field-work.ts:222-224`); the review summary is generic (`action-catalog.ts:2784-2812`) and never shows zone chips or selected acres |
| Plain-language blocked zone work | partial | partial | no | The engine refuses with `ZONE_NOT_MATURE` (GDD or cuts), `ZONE_PHI_BLOCKED` (day) and `ZONE_NOT_FOUND` (`crop-zones.ts:1222-1305`; `zone-fanout.ts:295-343`), and `language.ts` now explains them (`language.ts:1052-1057`); no next valid date or zone link is offered |
| Rollup names the lagging zone | no | no | no | The board header says quality is acre-weighted (`field-desk.tsx:746-752`) and the footer repeats the mean rule (`field-desk.tsx:961-966`); no summary names an outlier |
| Zone history across seasons | partial | partial | no | Per-zone histories are stored and bounded to four seasons (`field-history.ts:249-316`; `field-zones.ts:411+`), but nothing projects them into the dashboard - no `zoneHistory` appears in the Elysia layer - and the board shows current stage and GDD only (`field-desk.tsx:824-834`) |
| Zone briefing card in the inbox | no | no | no | `ZONE_STRESS_ALERT` and `FLOWER_CUT_STATUS` are built (`zone-observability.ts:607-651`) and reach the alerts list, but no briefing card groups them |
| AI zone briefing and zone calls | no | no | partial | Round trace groups calls by domain (`decision-trace-panel.tsx:195-270, 348-400`); no per-zone view or diff |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **Zone creation is a dead end in the UI.** The creation tool's `plan` and `samples` are arrays of objects; the generic form maps those to no input (`action-catalog.ts:2273-2300`), so the dialog shows a field picker and a max-zone count but can never build a zone set. (still open)
- **The zone board is a telemetry dump, not a management surface.** Twelve columns of rows, weight share, strip rows, cells, stage, GDD, status, quality and nutrient (`field-desk.tsx:759-854`) serve an analyst; a player gets no per-zone action, band or next step.
- **No zone picker anywhere.** `zoneId` is free text (`entity-options.ts:159-211`), and `get_zone_detail` requires a typed id (`observability.ts:1244-1252`) even though the desk already lists the ids.
- **A zone order can look like a field order.** The review summary is the generic label/value join (`action-catalog.ts:2784-2812`); zone chips and selected acres are never rendered, so `all zones` and `zone 3` look the same before commit.
- **The richest zone read is hidden behind an id.** `get_zone_detail` returns soil, stage, `yieldPotentialPct`, progress, prescriptions, grid and sensor scope (`observability.ts:1336-1376`), yet no board row links to it.
- **Yield potential never reaches a band.** The engine caps and stores it, but no component maps 82% to `Good` or shows a 0-200% slider.
- **The rollup is an average.** The board's headline says quality is acre-weighted (`field-desk.tsx:746-752`) with no outlier call-out - exactly the failure the prompt names.
- **Blocks arrive after commit.** A spray interval, PHI or completed-cuts refusal appears as a code and a free-text detail on the result (`crop-zones.ts:1261-1293`; `zone-fanout.ts:326-341`), not as a disabled zone with a reason and next date. (partly fixed: the code now has plain copy, `language.ts:1052-1057`)
- **`get_zone_alerts` is still a blind filter.** (new) The tool now takes an optional `type` string (`observability.ts:1532-1550`) but offers no picker of the alert types it can return, and its description still omits `FLOWER_CUT_STATUS` (`observability.ts:1530-1531`).
- **Zone histories are persisted but never shown.** (new) The engine keeps four seasons per zone (`field-history.ts:249-316`) and no dashboard slice reads them, so the prompt's "zone histories carry forward" has no player surface at all.

## Proposed UX

- **Zones tab on the field card** (Field desk): a compact per-zone list, one card per zone, each with a name, acres (`12.4 ac · 31%`), soil texture, a yield-potential bar with a band word (`Excellent / Good / Fair / Poor`), current crop and stage, moisture and trafficability, an alert chip and two verbs: `Work this zone` and `Details`.
- **Zone editor** (from `Edit zones`): the field map with selectable zone shapes and a simple table underneath; a live acre counter `38.4 of 40.0 ac · 1.6 ac unassigned` in `ac` to one decimal; `4 of 6 zones`; a 0-200% yield-potential slider with a numeric twin per zone; `From samples` and `Reset to samples`; `Save` carries the count and acres summary, and leaving prompts `Discard changes?`.
- **Zone work preview:** zone chips (`Z3 12.4 ac`, `Z4 8.0 ac`), total acres, seed or product, cost per zone, and any blocked zone with its reason (`under a 14-day spray interval - next valid Aug 3`) before `Commit`; the review step requires an explicit `Whole field` choice if the player meant that.
- **Honest rollup:** `Field average 82% - but Zone 3 is at 41%. Inspect Zone 3.` with a link, and each row keeps its own band.
- **Zone briefing** in the inbox: per-zone stage, next action, weather gate and the next enabling tool, grouped from the existing zone alerts.
- **Zone history:** a per-zone season list on the details page, carried forward with the field history.
- **Empty state:** `This field has no zones yet. Create them from a soil sample or draw them by hand.`
- **Primary flow:** open the Zones tab -> create from samples -> adjust one boundary -> plant one zone with the preview -> harvest one zone -> read the receipt and rollup.

## Data and server needs

- Map `yieldPotentialPct` (and a band word) into `ZoneRow` from the field observation (`field-desk.tsx:512-537`; `observability.ts:1345`).
- Add a zone family to `entityOptions` so `zoneId`/`zones[]` render as pickers with acres (`entity-options.ts:159-211`).
- Project per-zone history from `field.zoneHistories`/the zoned history store into `desks.crop` (`field-history.ts:249-316`; `field-zones.ts:411+`).
- Curate `define_management_zones`, `get_zone_detail` and `get_zone_alerts` as first-class actions with typed forms (`advanced-systems.ts:2658-2717`; `observability.ts:1224-1376, 1523-1562`).
- Project per-zone prescriptions, progress and history into `desks.crop` so the board and editor read one source instead of raw tool output.
- Return a structured block reason and next valid date from the zone work refusal and add `ZONE_FAILED`/`FLOWER_QUALITY_MISSING` copy beside the existing zone entries (`crop-zones.ts:1256-1307`; `language.ts:1052-1057`).
- Publish a rollup object (`fieldAveragePct`, `laggingZoneId`, `laggingPct`) rather than letting the UI recompute a mean.
- Keep zones, zone soil and zone history in the persisted field state across the year boundary (engine-owned, already stored).

## Accessibility

- Zones use labels and patterns as well as colour; the strip bar is `role="img"` with a text `aria-label` naming each band and the headland (`field-desk.tsx:902-905, 931-944`).
- The zone board is a real table with headers and a caption (`field-desk.tsx:754-798`); its rows get a keyboard-reachable detail button.
- The editor's table is the keyboard alternative to dragging; drawing is never required.
- Yield potential is announced as a number with a band word, and the slider has a numeric twin with a 44 px thumb.
- At 360 px the board rows become stacked cards and the editor table scrolls inside its own labelled region.
- Focus moves from the field card to the zone board and back.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can vary across its acres and that orders are normally whole-field.
- **Likely misconception:** zones are cosmetic overlays. The board must show that a zone order changes acres, seed, cost and blocks, and the rollup must name the lagging zone.
- **First success:** create zones from samples, plant one zone, and see a per-zone journal line with the field total beneath it.
- **Teaching order:** view a sample-based zone set, edit one boundary, plant one zone, harvest one zone, read the rollup.
- **Safe practice:** the editor validates count and acre total before saving, and a refused order leaves the field unchanged.

## Usability risks

- **Saving zones whose acres do not match the field** - prevention: a live counter against the field total and the 1-6 count; recovery: the counter highlights the gap and the draft stays open.
- **A zone order silently becoming whole-field** - prevention: the preview shows zone chips and total acres; recovery: the review requires an explicit whole-field choice.
- **A blocked zone spray with no reason** - prevention: the blocked zone names the interval, re-entry, plant-back or buffer; recovery: the preview shows the next valid date or another product.
- **Reading a zone average as every zone's state** - prevention: the rollup names the lagging zone and each row shows its band; recovery: the link opens that zone's history.
- **A zone with no soil record read as healthy** - prevention: the row says `no soil record` with a sampling action; recovery: planting warns or offers a sample first.
- **A yield slider changed without saving** - prevention: a dirty state with `Save` and the count/acres summary; recovery: `Discard changes?` keeps the draft on refusal.

## Emotional experience and pacing

- **Before:** the field looks flat and simple.
- **During:** discovery and precision - reshaping the field into a neighbourhood.
- **After:** control, because each zone gets what it needs.
- **Peak and ending:** the first per-zone harvest is the peak; the rollup that names the outlier is the honest ending.

## Juice and feedback moments

- **Zone created** (level 2): the zone card appears with acres and a band label; reduced motion: instant card; sound: none.
- **Zone order committed** (level 2): per-zone journal lines post with the field total below; reduced motion: instant lines; sound: none.
- **Rollup flags a lagging zone** (level 1): the field summary names Zone 3 and links to it; reduced motion: same; sound: none.

## Open questions

- Should yield potential be player-set, sample-derived, or both, and which wins when they disagree?
- How many zones are useful before management becomes fiddly - is six too many?
- Should a zone with no soil record block planting, or only warn?

## Acceptance criteria

- [ ] A student can create, edit and use zones without reading JSON or a tool name.
- [ ] The zone count and acre total are validated before the plan is saved.
- [ ] Each zone shows its soil, yield potential as a band, and current state.
- [ ] A zone-scoped order never becomes a whole-field order without an explicit choice.
- [ ] A blocked zone spray names the reason and the next valid date or zone.
- [ ] The field rollup names any lagging zone instead of hiding it in an average.
- [ ] Zone histories survive into the next season and are visible.
- [ ] Zones are readable by keyboard and screen reader.
- [ ] The zone editor and zone orders share one shell, and no tool name, JSON or raw zone id appears where a zone name works.
- [ ] Yield potential is a bounded 0-200% control with a band word, and the acre counter shows the field total and the gap.
- [ ] Zone orders end in a receipt with the field total, and expected yield is labelled `est.` beside the settled rollup.
- [ ] 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a zone-scoped order never silently becomes a whole-field order".

## Core dependencies (out of scope)

- Soil sampling, zone soil derivation, yield-potential effect on harvest and zone NAV are engine models.
- Spatial realism gating (`realism_v1`) and the bit-identical `standard` path are engine rules.
- Per-zone weather and microclimate come from the weather system; the UI displays them.
