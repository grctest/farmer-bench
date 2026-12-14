# Flower-zone specialist farmer (per-zone cuts and lot integrity) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/96-flower-zone-specialist-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field desk now carries a Zone Board table (`src/_astro/src/components/game/field-desk.tsx:635`, rendered at `:1230`) and a zoned cut mints a per-zone lot with field/zone/cut provenance that reaches the storage lot passport (`src/farmbench/engine/crop-zones.ts:1406-1446`, `src/_astro/src/game/lot-quality.ts:419-427`), but the cut board, parity column, rollup strip with a difference and the zone map are all still absent, and a whole-field flower cut still books one order across every zone and mints one `FL-<order>` lot (`src/farmbench/tools/registry-work-order-harvest.ts:723-724`, `src/farmbench/engine/crop-completion.ts:1535`).

## What the prompt asks for

- Enumerate zones before planting: zone ids, acres, soil and quality, current stands and the next enabling tool for every zone.
- Set up zones that add up: within the min/max zone count, unique ids, acres totalling the parent field within tolerance.
- Plant per zone honestly: acre bounds respected, seed per acre in the right unit, a notice when zones disagree about what is planted.
- Cut per zone and attribute every stem: positive integer count, unique lot id, cut number, grade, and a field rollup that does not collapse distinct zone stands.
- Keep units and quality per zone: stem or bunch preserved, no bushel fallback, no root-weight conversion for a flower lot.
- Keep lots traceable: a zone lot cannot be sold or consumed as a grain lot, duplicate ids rejected, provenance kept through the rollup.
- Compare repeat cuts across zones: a second cut in every zone with parity or an explained zone-specific cause.
- Reconcile and repeat: per-zone labour and revenue into the ledger and NAV, invariants after Night and a year boundary.
- Surfaces: a Zones desk or view with zone map, zone table, cut board and rollup strip; suggestion cards, journal and inbox.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enumerate zones before planting | partial | partial | partial | Zone Board lists field, zone, acres, weight, strip rows/cells, stage, GDD, status, quality, nutrient (`src/_astro/src/components/game/field-desk.tsx:668-700`); no crop, soil class or cut count column; `get_management_zones` pages 25 rows with acres/share/yield potential (`src/farmbench/tools/registry/advanced-systems.ts:2652-2749`) |
| Set up zones that add up | no | partial | partial | `define_management_zones` commits `Z-01..Z-06` from a plan (`src/farmbench/tools/registry/advanced-systems.ts:2544-2580`), bounded 1-6 (`src/farmbench/engine/field-zones.ts:31,34`) and field-acres checked at `:166`; it is not on the Zone Board's tool row (`src/_astro/src/components/game/field-desk.tsx:627-628`) |
| Plant per zone | no | partial | partial | Guided plant verb surfaces only machine and operator (`src/_astro/src/game/action-catalog.ts:141-149`) and no zone picker is curated (`src/_astro/src/game/action-fields.ts:148-168`); `zoneId`/`zones[]` exist on the raw tool (`src/farmbench/tools/registry/field-work.ts:240-281`) |
| Cut per zone with lot id and cut number | no | partial | partial | No cut board; zoned commit mints `L-<field>-<zone>-<crop>-Y<year>-cut<N>` (`src/farmbench/engine/crop-zones.ts:1406-1407`) and persists it (`src/farmbench/engine/crop-zone-commit.ts:1187-1207`); a whole-field order books every zone (`src/farmbench/tools/registry-work-order-harvest.ts:723-724,924-932`) and the non-zoned completion mints `FL-<order>` (`src/farmbench/engine/crop-completion.ts:1535`) |
| Rollup zones to the field | no | partial | partial | Zone Board has a per-row weight column (`src/_astro/src/components/game/field-desk.tsx:601-603`) but no totals row or difference chip (`:661-757`); the seam returns `fieldAcres` with zone rows (`src/farmbench/engine/crop-zones.ts:1691-1704`); mixed crops roll up to `null` (`:1555-1568`) |
| Unit and quality per zone, no bushel fallback | partial | partial | partial | Bunch unit on storage lots (`src/farmbench/engine/observe-views-slices.ts:263`) and the bunch-only refusal (`src/farmbench/engine/flower-enterprise.ts:49-76`); Zone Board quality is the grid mean, not the lot grade (`src/_astro/src/components/game/field-desk.tsx:744-748`) |
| Lot traceability and duplicate-id rejection | partial | partial | partial | Passport shows Field/Zone/Cut from the lot's own values (`src/_astro/src/game/lot-quality.ts:419-427`), carried by `StorageLotView` (`src/_elysia/app/src/protocol.ts:1361-1363`) through the `STORAGE_LOT_KEYS` allowlist (`src/_elysia/app/src/sessions/observation.ts:474-476`) from `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts:148-150`); `get_lot_provenance` still omits zone and cut (`src/farmbench/tools/registry/quotes.ts:627-660`) |
| Repeat-cut parity across zones | no | partial | partial | Per-zone `flowerCutting.cutsThisYear` is advanced in state (`src/farmbench/engine/crop-zones.ts:1484-1487`) but the zone projection carries only stand stage/GDD/status (`src/farmbench/engine/observe.ts:4431-4447`); zone detail returns order progress only (`src/farmbench/tools/registry/observability.ts:1358`) |
| Per-zone labour and revenue in the ledger/NAV | no | partial | partial | Zoned cut labour posts with a `field:zone` scope (`src/farmbench/engine/crop-zone-commit.ts:1241-1250,691-745`) but no per-zone rollup view exists |
| Zone alerts with an action | no | partial | partial | `get_zone_alerts` returns ZONE_COMPLETE / ZONE_STRESS_ALERT with cause chains (`src/farmbench/tools/registry/observability.ts:1526-1567`, `src/farmbench/engine/zone-observability.ts:544`); no zone alert list in the client |
| Keyboard path, table equivalent, units, reduced motion, plain copy | partial | partial | partial | The Zone Board is a native table and the only zone view, so no map needs a text equivalent yet; glossary has `headland` and `zone strip` but no zone, rollup, provenance or cut-number entry (`src/_astro/src/game/glossary.ts:985-1001`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- The Zone Board has no cut count, grade, lot id or crop column and no totals row: it is a zone/acres/stage/status table (`src/_astro/src/components/game/field-desk.tsx:668-700,756-757`).
- There is no cut board: no surface shows the selected zone's stand fraction, expected stems, grade band, labour or the cut number that will be minted.
- There is no zone map: the only spatial surface is the schematic field-tile grid (`src/_astro/src/components/play/farm-map.tsx:56-120`), which draws fields, not zone polygons.
- There is no parity column and no per-zone cut history: `zone.cropStand.flowerCutting` exists in state but is dropped from the zone observation (`src/farmbench/engine/observe.ts:4431-4447`).
- There is no rollup strip and no difference chip; the field total is never shown beside the zone sum.
- `get_zone_detail` reports the field's stand, not the zone's: `cropId: zone.cropId ?? field.cropStand?.cropId ?? null` and `stage: field.cropStand?.stage ?? null` (`src/farmbench/tools/registry/observability.ts:1346-1347`), and planting a zone sets `cropStand` without updating `zone.cropId` (`src/farmbench/engine/crop-zones.ts:567-592`), so a planted zone can read a null or stale crop and stage.
- The guided plant and harvest dialogs never offer zone scope (`src/_astro/src/game/action-catalog.ts:141-149,246-254`), so a per-zone cut is reachable only through the full tool form.
- Zone setup is buried: `define_management_zones` is absent from the Zone Board tool row (`src/_astro/src/components/game/field-desk.tsx:627-628`) and takes a JSON plan array.
- Zone alerts are not surfaced anywhere in the client, though the tool and the engine builder exist.
- The lot passport shows zone provenance, but `get_lot_provenance` does not (`src/farmbench/tools/registry/quotes.ts:627-660`), so the two lot readouts disagree about what provenance means.
- The per-field harvest summary merges repeat cuts under one field/crop/year key (`src/farmbench/engine/harvest-summary.ts:22-28,60-83`), so no per-zone cut series can be read from it.
- No glossary entries for zone, rollup, provenance or cut number (`src/_astro/src/game/glossary.ts:985-1001`).

## Proposed UX

- **Zones view on the field detail** (a tab beside Overview and Lots): the rollup strip pinned at the top, the zone table and map sharing one pane with a toggle, and the cut board opening only for the selected zone.
- **Rollup strip:** `Field: 6 zones, 24.0 acres, 3,840 stems, 96 bunches. Zones sum to 24.0 acres and 3,840 stems.` with a green check or an amber `0.2 ac over` chip that expands to the offending zone rows; stems are labelled `cut stems` and bunch counts `bunches`, never mixed.
- **Zone table columns:** zone id, acres, crop, stage, cuts taken (`2 of 4`), last grade, last lot id, and a parity delta; sortable, with a totals row that reconciles acres to the field and stems to the sum of zone lots.
- **Zone map:** the field drawn as zone polygons labelled with id and acres, tinted by stand stage, outlined when alerted, hover showing `cut 2 of 4`; selecting a polygon selects the table row and vice versa.
- **Cut board:** for the selected zone - stand fraction, expected stems, grade band, labour hours and cost, `Cut 2 of 4`, and a `Cut zone` primary whose preview names the lot id that will be minted and whether it is the final cut that returns the zone to fallow.
- **Plant sheet:** crop, seed rate with unit, `12 ac within the 0.4-40 ac zone bound`, and `Zone Z-5 is planted to a different crop` when zones disagree.
- **Zone alerts:** one line per alert with zone id, the code in words (`Z-4 has no stand`), and an action button (`Plant`).
- **Parity column:** `Cut 1: 610 stems, A` against `Cut 2: 620 stems, B` with an amber cause note (`heat stress during bloom`) when the engine explains the difference, and `cause not reported` otherwise.
- **Lot chip on the zone row:** `FL-Z3-C2`-style id linking to the storage passport that already shows Field/Zone/Cut.
- **Empty state:** "No zones yet. Split the field into zones to plant and cut each separately; the total must match the field." with `Split into zones`.
- **Primary flow:** open field -> Zones tab -> read the rollup -> `Split into zones` -> see the table and map -> plant one zone -> cut that zone -> read the minted lot id and cut number -> repeat on another zone -> watch the rollup reconcile -> compare cut 2 parity -> open a zone alert.
- **Copy:** every zone code is shown as a sentence first and a code second; `zone`, `rollup`, `provenance` and `cut number` are linked to new glossary entries on first use.

## Data and server needs

- Extend the zone projection with `cropId`, `cutsThisYear`, `expectedCutsPerYear`, `lastGrade`, `lastLotId` and a per-cut history, from `zone.cropStand.flowerCutting` and `zone.priorCropHistory` (`src/farmbench/engine/crop-zones.ts:1484-1487,1504-1519`), projected at `src/farmbench/engine/observe.ts:4431-4447`.
- A `zones` slice in `DeskViews` with a field rollup (acres, stems, bunches) and a difference value, reusing `fieldRollupCropId` (`src/farmbench/engine/crop-zones.ts:1555-1568`) and `describeManagementZoneSeam` (`:1633-1705`).
- Fix `get_zone_detail` to read the zone's own `cropStand` for crop and stage (`src/farmbench/tools/registry/observability.ts:1346-1347`).
- A parity projection per zone for cuts 1..n with a cause code when they differ; no cause code exists today.
- Zone alerts with an enabling tool, from `buildZoneAlerts` (`src/farmbench/engine/zone-observability.ts:544`).
- Per-zone labour and revenue from the cut settlement (`src/farmbench/engine/crop-zone-commit.ts:691-745`) rolled up beside the field.
- Zone id and cut number on `get_lot_provenance` (`src/farmbench/tools/registry/quotes.ts:627-660`) so both lot readouts agree with the passport (`src/_astro/src/game/lot-quality.ts:419-427`).
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:206`); zone yields and grades are engine values and must be published, not re-derived in the client.

## Accessibility

- Keyboard path: field -> Zones tab -> table row -> cut board -> Review -> Confirm, with focus trapped and restored (`useFocusTrap`, `src/_astro/src/components/game/action-dialog.tsx:68`).
- The zone map is always paired with the table; selection, alert outline and stage tint are duplicated as text so no meaning lives in polygon shape or colour.
- Units always: `3.2 acres`, `620 stems`, `grade B`, `lot L-F-001-Z-03-cut_flowers-Y1-cut2`, `cut 2`.
- Reduced motion stops polygon fill transitions and count-ups; the table is the stable surface.
- 8th-grade copy; glossary entries for zone, rollup, provenance and cut number on first use; codes are secondary to sentences.

## Player mental model and learnability

- **Prerequisites:** a field can be managed in parts; a lot is a tracked batch; a total should equal its parts; a cut is not the same as killing the stand.
- **Likely misconception:** that cutting a zone ends the stand. The correction is the cut board showing `Cut 2 of 4` and the zone row staying active until the final cut (`src/farmbench/engine/crop-zones.ts:1447-1494`).
- **First success:** split one field into two zones, plant one, cut it, and see the rollup reconcile.
- **Teaching order:** the zone table, then the map, then per-zone planting, then per-zone cut and lot id, then the rollup, then repeat-cut parity.
- **Safe practice:** practice mode; zone setup is editable; a cut is previewed and confirmed.

## Usability risks

- **The rollup hides a zone** - prevention: the rollup expands to zone rows and flags any difference; recovery: the zone table sorted by difference.
- **Two lot-id families teach the wrong lesson** - prevention: the zone row shows one lot chip with its zone and cut, and the passport repeats them; recovery: the passport's Field/Zone/Cut rows (`src/_astro/src/game/lot-quality.ts:419-427`).
- **The second cut is assumed to equal the first** - prevention: a parity column per zone with an explained cause; recovery: the zone detail and its cut history.
- **The same cut settles differently depending on the path** - the whole-field flower completion checks the cooler gate (`src/farmbench/engine/crop-completion.ts:1442-1475`) while the zoned harvest commit has no cooler check (`src/farmbench/engine/crop-zone-commit.ts:990-1257`); prevention: the cut board names the gate that applies; recovery: an honest notice with `hold_flowers`.
- **A stale zone detail erodes trust** - prevention: fix the zone stand read (`src/farmbench/tools/registry/observability.ts:1346-1347`); recovery: the Zone Board's own stage, which already reads the zone stand (`src/farmbench/engine/observe.ts:4440`).

## Emotional experience and pacing

- **Before:** curiosity about the field as a system of parts, and a little worry about the bookkeeping.
- **During:** steady, detail-focused attention, with a satisfying click each time the rollup reconciles.
- **After:** confidence when zones and field agree; a precise concern when they do not.
- **Peak and ending:** the peak is a full second cut with every zone reconciling; the ending is the season's per-zone summary. Remove the feeling of opaque totals.

## Juice and feedback moments

- **Zone planted** (level 2): the polygon fills with the crop tint and its row appears in the table; reduced motion: static polygon; sound: a soft stamp, opt-in.
- **Zone cut** (level 2): the stem count ticks into the zone row and a lot chip appears with its cut number; reduced motion: final numbers; sound: a snip, opt-in.
- **Rollup reconciles** (level 3): the difference chip settles to zero with a check; reduced motion: static check; sound: a quiet chime, opt-in.
- **Parity mismatch** (level 2): the zone row holds with an amber cause note; reduced motion: static note; sound: one low note, opt-in.

## Open questions

- Do students think in zones naturally, or does the map need a short guided split before the table makes sense?
- Should each zone's cut be a separate lot by default, or is one per-cut lot with zone provenance enough when a whole-field order cuts several zones at once?
- How many zones are legible before the table should collapse into groups, given the engine caps a field at six zones (`src/farmbench/engine/field-zones.ts:34`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The zone count stays within 1-6 and zone acres reconcile to the field with the tolerance shown.
- [ ] Each zone cut produces a positive integer stem count, a unique lot id and a cut number.
- [ ] Every zone lot shows its zone id and cut number on its passport and in `get_lot_provenance`.
- [ ] No flower lot can be converted to or sold as a grain lot, and a bushel fallback is refused with a plain reason.
- [ ] The rollup strip reconciles zones to the field and shows any difference explicitly.
- [ ] A second cut is available in every zone, with parity or a stated zone-specific cause.
- [ ] Zone alerts name the zone and an action.
- [ ] Each stage (orientation, setup, planting, cut counts, units, lots, parity) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Zone count bounds, acre tolerance, per-zone yield factors and rollup rules are engine math; the UI displays them.
- Whether zone tools are available under the current ruleset is an engine/readiness question; the UI shows the lock and its reason.
- Flower crop ids, stem units and cut counters are catalog/engine truth; a missing piece is an honest unavailable state.
- Lot-id uniqueness and invariants are engine authority, including whether a whole-field order may mint one `FL-` lot across zones.
- The contractor harvest path gates on the field stand (`src/farmbench/tools/registry/machinery/hire-contractor.ts:835-843`) and cannot see zone stands; that is an engine decision, not a UI one.
