# Zone rollup - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/05-zone-rollup-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - zone truth exists end to end in the engine: zones are published in the field observation (`observe.ts:1005-1015`, `:3718-3735`), the Night close rolls cells up by zone acres (`grid-tick.ts:954-1082`), zone crop value reaches scoring and NAV (`zone-nav.ts:19-73`, `scoring.ts:1498`), and `get_nav_breakdown` pages per-zone lines (`observability.ts:1478`); the dashboard, however, renders no zone table, no weight share, no field quality gauge and no Rollup evidence card.

## What the prompt asks for

- Per-zone soil and crop state, zone acreage, field quality and the NAV breakdown visible before the player acts.
- Zone quality weighted by worked area or acreage, not a plain average of cells.
- Uneven zones respected: a small high-quality zone cannot outweigh a large poor one.
- Zone crop value connected to scoring and shown in NAV, not left in an unused reader.
- Cause and effect: changing one zone moves field quality and NAV by the weighted amount in the same season.
- Honesty: an empty zone is neutral; an unavailable zone reading is never shown as zero.
- A season report with pass, fail or unavailable for weighting, zone value and settlement.
- Field-card zone list and quality chips, a field quality gauge, a Holdings NAV breakdown and a Rollup evidence card.
- Manual zone readers in the schema form; AI job view showing rollup calls, values and the NAV delta.
- A zone table (name, acres, cells, quality, weight share, contribution) sortable by weight.
- A field quality gauge with a "by acres" label and a large number.
- A NAV breakdown with crop value per zone, the total, and a "quality affects value" line.
- An uneven-zone comparison with both weight shares visible.
- An empty-zone state: "No cells in this zone - it contributes nothing to the mean", styled neutrally.
- Before commitment: "Harvesting Zone B raises field quality by 0.8 and NAV by about $1,240", with the estimate labelled.
- After commitment: "Field quality 71.2 (+0.8). NAV $184,300 (+$1,180)." as settled values.
- A warning such as "Zone A is 4% of the field; its high quality cannot outweigh Zone C's 60%."
- Never hide an unused zone value, an empty zone or an unavailable reading.
- Progression from a single-zone field and a simple bar, through multi-zone and the zone table, to NAV contribution, comparison and evidence.
- Recovery for a zone read before day close, a zone with no crop, an unchanged field quality and a NAV missing the zone value (never $0).
- A crew that harvests zone by zone, a plan that lists each zone once, and a settlement receipt that repeats the list so a double count is visible.
- Accessibility: number plus word plus shape; weight share as a percentage with acres; keyboard rows and a table twin; reduced motion; a first-use explanation of "rollup".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone list with soil/stand/acres | no | partial | partial | Zones are published (`observe.ts:1005-1015`, `:3718-3735`); `get_field_status` includes zone rows by default (`observability.ts:505`, `:525`); `get_zone_detail` pages per-zone detail (`observability.ts:1224-1300`) |
| Weighted zone mean and weight share | no | partial | partial | `qDayRollup` weights by `zoneAcres` (`grid-tick.ts:1055-1071`); `qDayByZone` is readable through `get_grid_status` (`grid.ts:118`) but no weight share is shown |
| Uneven-zone comparison | no | no | no | No UI compares zone contributions (`zone-observability.ts:139-233` exists engine-side only) |
| Zone crop value in NAV | no | partial | partial | `zoneGrowingLines` feeds `get_nav_breakdown` sections (`observability.ts:1478`); `finance-desk.tsx:773-810` shows only aggregate buckets |
| Cause-and-effect preview | no | no | no | `action-dialog.tsx` previews a settlement ticket, not a field-quality or NAV delta |
| Empty zone neutral, unavailable not zero | no | no | no | No zone UI exists to state either; `zoneGrowingLines` handles apportioned zones (`zone-observability.ts:202-233`) |
| Rollup evidence card | no | no | no | The season recap has no spatial section (`season-recap.ts:295-303`) |
| Zone alerts | partial | no | no | `zoneBriefingAlerts` feeds the alerts tab (`observe-views.ts:4385`, `:4527-4578`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- Zones are published but never rendered. `FieldDesk` flattens scalars only (`field-desk.tsx:98-129`); `zones` is an array and is skipped, so the field card shows no zone rows, no acres and no stand stage.
- The one "Zone factors" table is mislabelled. `zoneFactors` reads per-field irrigation values (`water-plan.ts:687-720`) and the table caption says "Per field · only reported values" (`water-desk.tsx:1017-1026`), so a player looking for zones is misled.
- Weight share is nowhere. The rollup is acreage-weighted in the engine (`grid-tick.ts:1070`), but no surface shows the weights, so the "all zones count equally" misconception is never corrected.
- Field quality is invisible. There is no gauge, no chip and no observation field carrying `qDay`; `gridQualityFactorFor` is consumed in settlement (`crop-completion.ts:1412`) and in the explain view (`observe-views.ts:2406`) only.
- NAV is aggregate-only. Per-zone crop lines exist behind `get_nav_breakdown` but not in the NAV panel, and no line says quality affects value (`finance-desk.tsx:773-810`).
- `get_zone_detail` and `get_field_status` are specialist tools reachable only through the generic form or the Manual tool index (`action-catalog.ts:1249-1266`), with no zone picker and no table.
- No empty-zone state and no unavailable styling exist; a missing zone value would simply not render.
- No evidence card for weighting, zone value, field quality, NAV and settlement.

## Proposed UX

- **Zone table on the field card.** Columns: zone, acres, cells, quality, weight share, contribution. Sortable by weight; each row expands to a mini strip showing its cells. A footer line reads "Field quality is weighted by acres."
- **Field quality gauge.** Beside the table, a large number with a word ("good 71"), a "by acres" label and a thin band for the target. The value is settled at Night and shows the day it was settled.
- **NAV breakdown.** In Holdings, a "Growing crops by zone" section: zone, acres, crop, value; a total; and the line "quality affects value". Unavailable rows say "unavailable until day close", never $0.
- **Uneven-zone comparison.** A small two-card compare: a small high-quality zone beside a large low-quality one, each with acres and weight share, and a sentence explaining which one moves the field.
- **Empty zone state.** "No cells in this zone - it contributes nothing to the mean", neutral gray, with a link to zone geometry.
- **Treatment/harvest preview.** The action dialog adds a "Field impact" block: "Field quality +0.8 (estimate) · NAV +$1,240 (estimate)", then the settled receipt after commit.
- **Rollup evidence card.** In the season recap: weighting, zone value, field quality, NAV and settlement, each pass / fail / unavailable with an evidence link.

Primary flow: open a field → read the zone table and gauge → compare two zones → open a zone's treatment → read the field-impact preview → confirm → read the settled field/NAV receipt → open the NAV breakdown → check the evidence card.

## Data and server needs

- Surface `zones` (id, acres, stand stage, GDD, status) already present in `FieldObservation` (`observe.ts:1005-1015`) through a typed `ZoneView` in `protocol.ts`.
- Publish the settled `qDay` and `qDayByZone` per field to the observation; today they live in `lastGridTickStats` and `get_grid_status` (`grid-tick.ts:189-201`, `grid.ts:118`).
- Expose weight share (zone acres / field acres) and zone contribution from the rollup (`grid-tick.ts:1055-1071`).
- Add per-zone NAV lines to the Holdings view, or link the existing `get_nav_breakdown` zone section (`observability.ts:1478`) into the NAV panel.
- Add a field-impact preview to the dispatcher's preview payload (field-quality and NAV deltas), labelled estimate until settled.
- Add zone options to `entity-options.ts` so zone-scoped forms do not ask for ids.
- Add a `RollupEvidenceView` to the report contract and the season recap (`season-recap.ts:19-40`).
- Keep zone acres and quality in the redacted payload; they are not seeds (`redact.ts:21-40`).

## Accessibility

- Quality is a number plus a word plus a shape ("good 71", a filled gauge), never color alone.
- Weight share is a percentage with acres beside it ("60% · 14.4 ac").
- The zone rows are keyboard navigable, and a table view carries the same data without the gauge.
- Reduced motion settles the gauge without a sweep; sound is opt-in, following `global.css:216-219`.
- Numbers use tabular figures and units (acres, cells, quality 0-100, dollars).
- "Rollup" is explained on first use as "how the field average is built from zones".

## Player mental model and learnability

- **Prerequisites:** the student knows a field has zones of different sizes and that an average can be unfair.
- **Likely misconception:** "All zones count equally." The correction is the weight-share column and the uneven-zone comparison.
- **First success:** seeing a small zone's quality barely move the field gauge.
- **Teaching order:** zone cards → weight share → field gauge → NAV → comparison → evidence.
- **Safe practice:** a practice field where every change is previewed before commit.

## Usability risks

- **An arithmetic mean is read as field quality** - prevention: a "weighted by acres" label and visible weight shares; recovery: open the breakdown.
- **A small zone dominates visually** - prevention: zone card size scales with acres; recovery: sort by weight.
- **Trust risk: NAV changes without a matching zone change** - prevention: NAV breakdown lines per zone; recovery: the evidence card.

## Emotional experience and pacing

- **Before:** curiosity about the field's weakest part.
- **During:** reading the table and comparing contributions.
- **After:** confidence when the numbers reconcile; suspicion when they do not.
- **Peak and ending:** the uneven-zone comparison is the peak; the ending is a NAV line the player can explain. Remove the feeling that averages hide things.

## Juice and feedback moments

- **Zone inspected** (level 1): the zone's strip lifts slightly; reduced motion: an outline; sound: none.
- **Field gauge settles** (level 2): the needle moves and the number counts to the settled value; reduced motion: final value; sound: one soft tick.
- **NAV milestone** (level 3): a ledger line stamps with the delta; reduced motion: static; sound: a coin, opt-in.

## Open questions

- Should weight share be visible to new players or only on demand?
- Is NAV per zone motivating or overwhelming?
- Which words for quality map cleanly to the numbers?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Zone means are acreage- or worked-area weighted, and the weight share is visible.
- [ ] A small high-quality zone does not outweigh a large low-quality zone in field quality.
- [ ] Zone crop value appears in the NAV breakdown and the total.
- [ ] A changed zone moves field quality and NAV by the shown weighted amount in the same run.
- [ ] Empty zones are neutral and labelled, and unavailable zone values are never shown as zero.
- [ ] Evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- Cell quality, zone weighting and NAV scoring are engine-owned (`grid-tick.ts`, `zone-nav.ts`, `scoring.ts`); the UI displays them.
- Zone geometry that defines acreage is engine-owned.
- Missing values keep an honest unavailable state rather than a UI estimate.
- A field-impact preview needs dispatcher preview support before the dialog can promise it.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - Zones are published but never rendered. `FieldDesk` flattens scalars only (`field-desk.tsx:98-129`); `zones` is an array and is skipped, so the field card shows no zone rows, no acres and no stand stage.
  - The one "Zone factors" table is mislabelled. `zoneFactors` reads per-field irrigation values (`water-plan.ts:687-720`) and the table caption says "Per field · only reported values" (`water-desk.tsx:1017-1026`), so a player looking for zones is misled.
  - Weight share is nowhere. The rollup is acreage-weighted in the engine (`grid-tick.ts:1070`), but no surface shows the weights, so the "all zones count equally" misconception is never corrected.
  - Field quality is invisible. There is no gauge, no chip and no observation field carrying `qDay`; `gridQualityFactorFor` is consumed in settlement (`crop-completion.ts:1412`) and in the explain view (`observe-views.ts:2406`) only.
  - NAV is aggregate-only. Per-zone crop lines exist behind `get_nav_breakdown` but not in the NAV panel, and no line says quality affects value (`finance-desk.tsx:773-810`).
  - `get_zone_detail` and `get_field_status` are specialist tools reachable only through the generic form or the Manual tool index (`action-catalog.ts:1249-1266`), with no zone picker and no table.
  - No empty-zone state and no unavailable styling exist; a missing zone value would simply not render.
  - No evidence card for weighting, zone value, field quality, NAV and settlement.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
