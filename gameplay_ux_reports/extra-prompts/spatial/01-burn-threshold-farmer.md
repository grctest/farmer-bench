# Burn threshold - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/01-burn-threshold-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the field card publishes N/P/K readings and a target band (`crop-desk.tsx:340-381`, `input-plan.ts:204-255`), and the engine folds a per-cell nutrient factor into settled crop quality (`grid-tick.ts:778-815`, `crop-completion.ts:1412`), but there is no burn threshold, burn layer, half-versus-whole comparison, burn receipt or Spatial evidence card anywhere in the dashboard.

## What the prompt asks for

- Per-cell nutrient and spray state when the season simulates cells, and a clearly labelled whole-field value when it does not.
- Locality of burn: a half-field pass at double rate burns the worked half, and unworked cells never contribute to that severity.
- Legacy parity: at the same total product, worked cells burn as severely as under a whole-field pass.
- A visible distinction between a real burn and a preview, and between a simulated cell and a fallback number.
- Burned cells settle into a same-season quality, yield or farm-value delta, not a footnote.
- A ruleset explanation for why zone and cell views are unavailable, without pretending they exist.
- A season report with pass, fail or unavailable per part of the guarantee.
- Field-card nutrition bars with a burn floor notch; a Burn layer; a coverage brush with a "2x on half" preset; a comparison drawer; a ruleset notice; an empty state.
- Before commitment: covered acres, rate, product, projected burned cells and cost, with projected burn marked as an estimate.
- After commitment: a journal line such as "Sprayed 12 of 24 acres at 2x. 8 cells at the burn floor, 3 burned. Field quality -2.1."
- Warnings for spending the whole product budget on half the field and for non-simulated per-cell burn; never zero burn shown as if measured.
- Progression: simple warning icon first, brush and comparison after the first spray, Burn layer and evidence later.
- Failure recovery for a locked field, missing per-cell data, unequal comparison rates and an unexpected result.
- Crew mask preview, auto-repeat that never silently changes mask or rate, and a receipt that survives later crews.
- Accessibility: color plus hatch plus word, keyboard brush, units, estimate styling, reduced motion, and a first-use definition of "burn".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field nutrient read | partial | partial | partial | `crop-desk.tsx:340-381` renders N/P/K gauges with a target band; `field-desk.tsx:80-96` groups nutrient hints; `observe.ts:1033-1034` publishes soil nitrate/ammonium only |
| Burn threshold or floor | no | no | no | No burn field exists in `FieldObservation` (`observe.ts:942-1233`); the glossary has no burn term (`glossary.ts` terms list) |
| Per-cell nutrient/spray state | no | partial | partial | `get_grid_status` publishes `qDayByZone` and moisture but no nutrient-by-zone (`grid.ts:97-130`); `get_field_status` has zone rows by default (`observability.ts:525`) |
| Burn layer on the map | no | no | no | The farm map is an acre-weighted field treemap with no layers (`farm-board.tsx:118-235`, `map-layout.ts:102-115`) |
| Half-field pass / coverage brush | no | partial | partial | Spray accepts `zoneId`/`zones` text args (`field-work.ts:240-278`) but the dialog is a generic schema form (`action-dialog.tsx:447-550`) with no mask painting |
| Half-versus-whole comparison | no | no | no | No comparison surface in `action-dialog.tsx:249-382` |
| Burn receipt after a pass | partial | partial | partial | `journal-panel.tsx:202-222` shows raw `details` key/values under the last receipt; `outcome-banner.tsx:197-239` shows a headline and code only |
| Downstream quality/value delta visible | no | no | no | `gridQualityFactorFor` multiplies stand quality in settlement (`crop-completion.ts:1412`, `crop-completion-harvest.ts:427`) but no observation field carries it |
| Ruleset / fallback explanation | no | no | no | The HUD hard-codes a "Standard · scored" badge (`farm-summary.tsx:39`) while the engine runs `realism_v1` (`run-config.ts:241`) |
| Season evidence card | no | no | no | `buildSeasonRecap` has summary, money, score and decisions only (`season-recap.ts:295-303`; `season-recap.tsx:86-152`) |
| Honest unavailable state | no | no | no | No burn data reaches the UI, so there is neither a zero nor an "unavailable" card |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No burn semantics reach the player: `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:254-289`) and over-rate phytotoxicity (`crop-operations.ts:974-992`) settle into quality, but `FieldObservation` carries no burn, ratio or floor field.
- The quality factor is invisible. `gridQualityFactorFor` (`grid-tick.ts:232-251`) mutates the stand used by harvest and by the explain view (`observe-views.ts:2406`) with no labelled number the player can inspect.
- The field card is a generic record dump: `FieldDesk` lists scalar fields and up to ten regex-matched hints (`field-desk.tsx:160-229`) with no burn badge, no per-zone split and no "at the limit" wording.
- There is no map layer system at all, so "Burn layer", "Coverage mask" and "Buffer hatch" have no home; `FarmBoard` draws one rect per field.
- The spray and fertilize dialogs are schema-driven forms. They cannot paint a mask, show a worked fraction, preview burned cells or compare two rates.
- Zone ids are free text: `ZONE_SCOPE_PROPERTIES` (`field-work.ts:240-278`) says ids come from `get_zone_detail`, but `entity-options.ts` has no zone option source, so the Guided form asks for an id the player cannot browse.
- The only burn-adjacent receipt is a raw details disclosure; `explainCode` has no burn or grid codes and falls back to de-underscored text (`language.ts:32-37`).
- The season recap is a ledger-only dialog; there is no Spatial evidence section to pin a pass, fail or unavailable row to.

## Proposed UX

- **Field card nutrition row (Guided Farm).** N, P and K as three compact bars with units (`kg/ha`), a notch drawn at the burn floor and the words "at the limit" when a value sits on it. When zones exist, a segmented variant shows one segment per zone with acres in the tooltip; when no grid exists, a single "Whole-field only" chip replaces the segments and links to the ruleset note.
- **Burn layer.** A layer rail above the farm map with three toggles: Fields (default), Burn, Weather. Burn shades worked cells by severity in three steps with a hatch for burned cells, a legend ("light / heavy · 3 cells burned") and a neutral unworked fill. Selecting a field opens its burn summary.
- **Application dialog.** A "Spray half at 2x" preset beside the manual mask brush. The brush is a small field rectangle: arrows move, shift extends, B toggles the buffer overlay; a readout shows "12.0 of 24.0 ac · 50%" and the rate. A burn-risk meter sits under it with the projected burned-cell count labelled "estimate".
- **Comparison drawer.** Two columns, "Half-field at 2x" and "Whole field at 1x", the same total product, a per-column severity, and a "Match total rate" button that disables when the rates differ.
- **Ruleset notice.** "Zones and cells are simulated in Realism seasons. A whole-field value is shown when they are not." with a link to the run's configuration in the run report.
- **Burn receipt.** A journal entry and a field-card row: worked acres, rate, cells at the floor, cells burned, and the settled quality delta with a "settled" tag; a link opens the field's history.
- **Spatial evidence card.** In the season recap: threshold parity, partial coverage, live application and settlement, each pass / fail / unavailable with a one-line reason and an evidence link.
- **Empty state.** "No spray or fertilizer pass yet. The burn layer appears after your first application." with a "Spray a field" button.

Primary flow: open the field card → read the nutrition row and burn badge → press "Spray half at 2x" → paint or accept the preset → read worked acres, rate, projected burn and cost → Review → confirm → read the receipt → open the Burn layer → open the evidence card at season end.

## Data and server needs

- Publish a burn summary per field in `FieldObservation`: cells at the floor, burned cells, max severity, per-zone counts, and the settled `qDay` factor that settlement used. Today neither exists (`observe.ts:942-1233`).
- Extend `get_grid_status` (`grid.ts:97-130`) with the nutrient raster means it already computes at Night (`grid-tick.ts:967-1082`) so the Manual read matches the map.
- Add coverage summary fields to the work-order observation (`WorkOrderObservation`, `observe.ts:1672-1700`) - worked acres, worked fraction and any simplification note; the mask fallback currently only emits a notice (`scheduler/index.ts:1108-1122`).
- `TurnContext`/`protocol.ts` needs a typed `burn`/`spatial` projection if the field card is to be more than a generic record list (`protocol.ts:1195-1205`).
- The receipt's quality delta must come from the settlement value, not a UI recomputation; `gridQualityFactorFor` stays authoritative (`grid-tick.ts:232-251`).
- Season-recap evidence rows need a report section in `RunReportView`/`SeasonRecap` (`season-recap.ts:19-40`) and a link to a grid snapshot.
- Redaction must keep the burn summary: it is not a seed and `spatialCellM` is already an allowed provenance field (`redact.ts:21-40`).

## Accessibility

- Burn severity always carries a hatch pattern and the word "light" or "heavy", never color alone (`farm-board.tsx` already puts text labels on tiles).
- The brush is keyboard-operable with arrow/shift semantics and an `aria-live` readout of worked acres, so the mask is usable without a pointer.
- Numbers carry units: `kg/ha` for nutrients, acres to one decimal, burned cells as integers; estimates get a dotted underline and the visible word "estimate".
- Reduced motion turns ember pulses into a static hatch; the existing `prefers-reduced-motion` block (`global.css:216-219`) already disables `fb-rise` and `fb-pulse-dot`.
- The map legend is a text list, and the burn summary is also a table so screen readers do not depend on SVG shading.
- "Burn" is defined on first use as "too much product in one spot" and added to the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows fertilizer helps up to a point, that more is not always better, and that one field is not uniform.
- **Likely misconception:** "Half the field at double rate is the same as the whole field." The comparison drawer must show the same total product with a different severity, not just say it.
- **First success:** painting a half-field mask and watching only that half darken in the preview.
- **Teaching order:** whole-field warning icon → paint a mask → compare half against whole → read the receipt → open the evidence card.
- **Safe practice:** a practice field in a practice session; the mask is discarded unless the pass is confirmed, and the pass can be cancelled before the day closes.

## Usability risks

- **The player reads a field average and misses local burn** - prevention: the map shows burned cells and a count, not just a mean; recovery: open the Burn layer and the receipt.
- **The player assumes cells are simulated when the grid is LOD-degraded or absent** - prevention: the "Whole-field only" chip and a visible LOD warning; recovery: read the whole-field value or raise detail on a smaller field.
- **Trust risk: a green badge while cells are burned** - prevention: the badge derives from the worst cell and names the count; recovery: the evidence card lists the disagreement as a finding.

## Emotional experience and pacing

- **Before:** caution - "I want to feed this field without hurting it."
- **During:** focused painting and rate tuning while the risk meter stays quiet.
- **After:** relief when the burn matches the estimate; healthy suspicion when it does not.
- **Peak and ending:** the side-by-side comparison is the peak; the ending is a receipt that confirms parity or becomes a filed finding. Remove the feeling that the numbers are decorative.

## Juice and feedback moments

- **Mask painted** (level 1): cells tint under the brush; reduced motion: instant tint; sound: a soft brush tick, opt-in.
- **Burn appears** (level 2): ember-orange cells pulse once with a count; reduced motion: static hatch and count; sound: a dry crackle, opt-in.
- **Comparison settles** (level 2): both columns stamp "match" or "differs"; reduced motion: static stamp; sound: one comparison tone.
- **Evidence card passes** (level 3): a milestone seal when every row passes; reduced motion: static seal; sound: a quiet completion chime.

## Open questions

- Should a student see the burn threshold values, or only the words "at the limit"?
- Is half-versus-whole a teaching moment or too technical for a first season?
- How much burn history should the map keep before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Burn layer shades worked cells only; unworked cells are never shown as burned.
- [ ] A half-field pass at double rate shows the same burn severity on worked cells as a whole-field pass at the same total rate, or an honest unavailable state explains why not.
- [ ] A season without a simulated grid shows a whole-field value with a visible reason, never a fake cell grid.
- [ ] Burned cells produce a downstream quality or value delta in the same season, shown with its settled value.
- [ ] The Spatial evidence rows are pass, fail or unavailable, each linked to its evidence.
- [ ] The comparison refuses unequal total rates or explains the difference.

## Core dependencies (out of scope)

- Per-cell burn thresholds, coverage measurement and the zone/cell gating are engine-owned; the UI displays them and never recomputes burn.
- The legacy whole-field scalar path remains authoritative when the grid is absent.
- If the engine does not publish a per-cell value, the UI keeps an honest unavailable state rather than an estimate.
- Durable burn history and report evidence need engine snapshot and report support before the season card can link to them.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - No burn semantics reach the player: `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:254-289`) and over-rate phytotoxicity (`crop-operations.ts:974-992`) settle into quality, but `FieldObservation` carries no burn, ratio or floor field.
  - The quality factor is invisible. `gridQualityFactorFor` (`grid-tick.ts:232-251`) mutates the stand used by harvest and by the explain view (`observe-views.ts:2406`) with no labelled number the player can inspect.
  - The field card is a generic record dump: `FieldDesk` lists scalar fields and up to ten regex-matched hints (`field-desk.tsx:160-229`) with no burn badge, no per-zone split and no "at the limit" wording.
  - There is no map layer system at all, so "Burn layer", "Coverage mask" and "Buffer hatch" have no home; `FarmBoard` draws one rect per field.
  - The spray and fertilize dialogs are schema-driven forms. They cannot paint a mask, show a worked fraction, preview burned cells or compare two rates.
  - Zone ids are free text: `ZONE_SCOPE_PROPERTIES` (`field-work.ts:240-278`) says ids come from `get_zone_detail`, but `entity-options.ts` has no zone option source, so the Guided form asks for an id the player cannot browse.
  - The only burn-adjacent receipt is a raw details disclosure; `explainCode` has no burn or grid codes and falls back to de-underscored text (`language.ts:32-37`).
  - The season recap is a ledger-only dialog; there is no Spatial evidence section to pin a pass, fail or unavailable row to.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: burn thresholds are now published (`src/_elysia/app/src/sessions/observation.ts:4019`) and rendered in the field card (`field-desk.tsx:795-817`), the glossary defines Burn (`glossary.ts:955-961`) and the season recap has a Burn threshold row (`season-recap.ts:729-737`); no burn layer, mask brush, half-vs-whole comparison or burn receipt was found.
