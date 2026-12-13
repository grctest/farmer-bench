# Flower-zone specialist farmer (per-zone cuts and lot integrity) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/96-flower-zone-specialist-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - zone definition, zone reads, zone-scoped planting and harvest, zone alerts and zoned work-order slices exist in the engine, but there is no Zones desk, zone map, zone table, cut board or rollup strip, and a whole-field flower harvest books one order across every zone and mints one `FL-` lot, so zone provenance is lost before it reaches the lot passport.

## What the prompt asks for

- Enumerate zones before planting: zone ids, acres, soil and quality state, stands and the next enabling tool.
- Set up zones that add up: within min/max zone count, unique ids, acres totalling the parent field within tolerance.
- Plant per zone honestly, with acre bounds, seed per acre in the right unit, and a notice when zones disagree.
- Cut per zone and attribute every stem: positive integer count, unique lot id, cut number, grade, and a field rollup that does not collapse zone stands.
- Keep units and quality per zone: stem or bunch preserved, no bushel fallback, no root-weight conversion.
- Keep lots traceable: a zone lot cannot be sold as a grain lot, duplicate ids are rejected, and the rollup keeps provenance.
- Compare repeat cuts across zones with parity or an explained zone-specific cause.
- Reconcile per-zone labour and revenue into the ledger and NAV, and hold invariants across Night and a year boundary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enumerate zones before planting | no | partial | partial | `get_management_zones` pages zones with acres, share, yield potential and prescriptions (`src/farmbench/tools/registry/advanced-systems.ts:2585-2675`); `get_zone_detail` adds soil, stand and progress (`src/farmbench/tools/registry/observability.ts:1226-1300`); no zone table in the client |
| Set up zones that add up | no | partial | partial | `define_management_zones` calls `createFieldZones` (`src/farmbench/tools/registry/advanced-systems.ts:2440-2575`); acre tolerance `ZONE_ACRES_TOLERANCE = 0.01` (`src/farmbench/engine/field-zones.ts:40,166-170`); no zone map or setup flow |
| Plant per zone | partial | partial | partial | Zone scope on field work (`src/farmbench/tools/registry/field-work.ts:224-281`); the generic `plant` card never mentions zones (`src/_astro/src/game/action-catalog.ts:44-54`) |
| Cut per zone with lot id and cut number | no | partial | partial | Zoned fan-out harvest (`src/farmbench/tools/registry-work-order-harvest.ts:673-930`); one order can book many zones (`:723-756`) and mints one lot `FL-<order>` (`src/farmbench/engine/crop-completion.ts:1535`); the cut counter is per stand (`src/farmbench/engine/flower-contract.ts:150-185`); no cut board |
| Rollup zones to the field | no | partial | partial | The described zone seam returns field acres and zone rows (`src/farmbench/tools/registry/advanced-systems.ts:2655-2675`); no rollup strip and no difference chip in the client |
| Unit and quality per zone, no bushel fallback | partial | partial | partial | Bunch unit and `FLOWER_BUNCH_ONLY` refusal (`src/farmbench/engine/flower-enterprise.ts:47-74`); per-zone commodity lot with grade/moisture provenance (`src/farmbench/engine/crop-zones.ts:1135`); zone is not on the lot passport |
| Lot traceability and duplicate-id rejection | partial | partial | partial | `get_lot_provenance` reports product, source lot and flower lineage but no zone or cut number (`src/farmbench/tools/registry/quotes.ts:616-670`); inventory ids are unique by construction |
| Repeat-cut parity across zones | no | partial | partial | `flowerCutting` is per stand (`src/farmbench/engine/observe-views.ts:2798-2812`); no parity column or explained cause |
| Per-zone labour and revenue in the ledger/NAV | partial | partial | partial | Cut labour posts per order (`src/farmbench/engine/crop-completion.ts:1519-1526`); zone work-order slice is projected (`src/farmbench/engine/observe-views.ts:4211,4267-4323`); no per-zone rollup |
| Zone alerts with an action | partial | partial | partial | `get_zone_alerts` returns ZONE_COMPLETE / ZONE_STRESS_ALERT and cause chains (`src/farmbench/tools/registry/observability.ts:1528-1565`); alerts feed observation (`src/farmbench/engine/observe-views.ts:4384-4390`); no zone alert list in the client |
| Keyboard path, table equivalent, units, reduced motion, plain copy | no | no | no | No zone surface exists to test; glossary has no zone, rollup, provenance or cut-number entry (`src/_astro/src/game/glossary.ts:12-480`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- No Zones desk or zone view on the field: the map, table, cut board, rollup strip and alerts all have engine data but no UI.
- Whole-field zoned harvest merges zones into one order and one lot (`src/farmbench/tools/registry-work-order-harvest.ts:723-756`, `src/farmbench/engine/crop-completion.ts:1535`), so `lot FL-Z3-C2`-style per-zone lot identity is not the default.
- The lot passport carries no zone id and no cut number (`src/farmbench/tools/registry/quotes.ts:616-670`), so provenance stops at the order.
- No rollup strip reconciles zone acres or stems to the field total, and no difference chip exists.
- No parity column for the second cut and no explained zone-specific cause.
- Zone alerts are not surfaced, and `define_management_zones` is buried in Manual tools with a JSON-shaped zone definition.
- No glossary entries for zone, rollup, provenance or cut number; no plain-language copy for zone codes.

## Proposed UX

- **Zones view on the field detail** (a tab beside Overview and Lots, not a new desk): the rollup strip stays visible at the top, the map and table share one pane with a toggle, and the cut board opens only for a selected zone.
- **Rollup strip:** `Field: 6 zones, 24.0 acres, 3,840 stems cut, 96 bunches. Zones sum to 24.0 acres and 3,840 stems.` with a green check or amber `0.2 ac over` chip that expands to the offending zone rows.
- **Zone table:** one row per zone - id, acres, crop, stage, cuts taken, last grade, last lot id - sortable, with a totals row. The map is the alternate view, never the only one.
- **Zone map:** polygons labeled with zone id and acres, tinted by stage, outlined when alerted; hover shows the cut count; selecting a polygon selects the table row.
- **Cut board:** selected zone, stand fraction, expected stems, grade band, labour, `Cut 2 of 4`, and a `Cut zone` primary that previews the lot id that will be minted (`FL-Z3-C2`).
- **Plant sheet:** crop, seed rate with unit, `12 ac within the 0.4-40 ac zone bound`, and a warning `Zone Z-5 is planted to a different crop` when zones disagree.
- **Zone alerts:** one line per alert with zone id, code in words, and an action (`Z-4 has no stand - Plant`).
- **Parity column:** `Cut 1: 610 stems, A` vs `Cut 2: 620 stems, B` with an amber cause note `heat stress during bloom` when they diverge.
- **Empty state:** "No zones yet. Split the field into zones to plant and cut each separately; the total must match the field." with `Split into zones`.
- **Primary flow:** open field -> Zones tab -> read the rollup -> open Setup -> define zones within bounds -> see the table and map -> plant one zone -> cut that zone -> read the minted lot id and cut number -> repeat on another zone -> read the rollup reconcile -> compare cut 2 parity -> inspect the zone alerts.

## Data and server needs

- A `zones` slice in `DeskViews` with per-zone id, acres, crop, stage, cuts taken, grade, last lot id and cut number, plus a field rollup and a difference value, from the described zone seam (`src/farmbench/tools/registry/advanced-systems.ts:2655-2675`).
- A parity projection per zone for cuts 1..n with a cause code when they differ.
- Zone id and cut number on the lot passport (`get_lot_provenance`, `src/farmbench/tools/registry/quotes.ts:616-670`) or on the harvest result so the UI can show provenance.
- Zone alerts with an enabling tool, from `buildZoneAlerts` (`src/farmbench/tools/registry/observability.ts:1528-1565`).
- Per-zone labour and revenue rollup from the cut settlement and the zone work-order slice (`src/farmbench/engine/observe-views.ts:4211`).
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); zone yields are engine math and must be published, not derived in the client.

## Accessibility

- Keyboard path: field -> Zones tab -> table row -> cut board -> Review -> Confirm, with focus trapped and restored (`useFocusTrap`, `src/_astro/src/components/game/action-dialog.tsx:52`).
- The zone map has a full table equivalent; no meaning lives only in polygon shape or colour.
- Units always: `3.2 acres`, `620 stems`, `grade B`, `lot FL-Z3-C2`, `cut 2`.
- Reduced motion stops map transitions; the table is the stable surface.
- 8th-grade copy; glossary entries for zone, rollup, provenance and cut number on first use.

## Player mental model and learnability

- **Prerequisites:** a field can be managed in parts; a lot is a tracked batch; a total should equal its parts.
- **Likely misconception:** that a zone cut is the same as a field harvest. The correction is the cut board showing the cut number and the stand staying open, plus the rollup that keeps zones distinct.
- **First success:** plant two zones, cut one, and see the rollup reconcile.
- **Teaching order:** the zone map, then per-zone planting, then per-zone cut and lot id, then the rollup, then repeat-cut parity.
- **Safe practice:** practice mode; zone setup is editable; a cut is confirmed.

## Usability risks

- **The rollup hides a zone** - prevention: the rollup expands to zone rows and flags any difference; recovery: the zone table sorted by difference.
- **Lots are merged at the field level** - prevention: every lot carries its zone id and cut number; recovery: the lot passport.
- **A bushel fallback converts a flower lot** - prevention: the unit is shown on every quantity and mismatches are refused; recovery: an honest unavailable state.
- **The second cut is assumed to equal the first** - prevention: a parity column per zone with an explained cause; recovery: the zone detail.

## Emotional experience and pacing

- **Before:** curiosity about the field as a system of parts.
- **During:** steady, detail-focused attention, with a satisfying click each time the rollup reconciles.
- **After:** confidence when zones and field agree; a precise concern when they do not.
- **Peak and ending:** the peak is a full second cut with all zones reconciling; the ending is the season's per-zone summary. Remove the feeling of opaque totals.

## Juice and feedback moments

- **Zone planted** (level 2): the polygon fills with the crop tint and the row appears in the table; reduced motion: static polygon; sound: a soft stamp, opt-in.
- **Zone cut** (level 2): the stem count ticks into the zone row and a lot chip appears; reduced motion: final numbers; sound: a snip, opt-in.
- **Rollup reconciles** (level 3): the difference chip settles to zero with a check; reduced motion: static check; sound: a quiet chime, opt-in.
- **Parity mismatch** (level 2): the zone row holds with an amber cause note; reduced motion: static note; sound: one low note, opt-in.

## Open questions

- Do students think in zones naturally, or does the map need a short guided split?
- Should each zone's cut be a separate lot by default, or is a per-cut lot with zone provenance enough?
- How many zones are legible before the table should collapse into groups?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The zone count stays within the engine's minimum and maximum, and zone acres reconcile to the field.
- [ ] Each zone cut produces a positive integer count, a unique lot id and a cut number.
- [ ] Every lot shows its zone id and cut number on its passport.
- [ ] No flower lot can be converted to or sold as a grain lot, and a bushel fallback is refused.
- [ ] The rollup strip reconciles zones to the field and shows any difference explicitly.
- [ ] A second cut is available in every zone, with parity or a stated zone-specific cause.
- [ ] Zone alerts name the zone and an action.
- [ ] Each stage (orientation, setup, planting, cut counts, units, lots, parity) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Zone count bounds, acre tolerance, per-zone yield factors and rollup rules are engine math; the UI displays them.
- Whether zone tools are available under the current ruleset is an engine/readiness question; the UI shows the lock and its reason rather than pretending the zones exist.
- Flower crop ids, stem units and cut counters are catalog/engine truth; a missing piece is an honest unavailable state.
- Lot-id uniqueness and invariants are engine authority.
