# Flower-zone specialist farmer (per-zone cuts and lot integrity) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/96-flower-zone-specialist-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - zones are modelled and the Zone board renders per-zone acres, weight share, strip rows, stage, GDD, quality and nutrient, while zone cuts in the engine mint lots with zone provenance and cut numbers and publish per-zone alerts; but zone creation is a Manual specialist tool, zone scope is typed as free text on the guided forms, the board has no cut counts, grades, lot ids or flower unit, no field rollup reconciliation, no parity view and no zone map.

## What the prompt asks for

- Enumerate zones before planting: ids, acres, soil and quality state, current stands and the next enabling tool for every zone.
- Set up zones that add up: within the min and max zone count, unique ids, and acres that total the parent field within tolerance.
- Plant per zone honestly: acre bounds respected, seed rate in the right unit, and a notice when zones disagree about what is planted.
- Cut per zone and attribute every stem: a positive integer count, a unique lot id, a cut number and a grade, with a field rollup that does not collapse distinct zone stands.
- Keep units and quality per zone: a stem or bunch unit preserved, no bushel fallback, no root-weight conversion for a flower lot.
- Keep lots traceable: a zone lot cannot be sold or consumed as a grain lot, duplicate ids are rejected, and the rollup keeps provenance.
- Compare repeat cuts across zones: a second cut in every zone with parity or an explained zone-specific cause.
- Reconcile and repeat: per-zone labour and revenue into the ledger and NAV, invariants after Night and a year boundary.
- Show warnings: acres out of tolerance, two zones with different crops, a cut with no stand, a lot-id collision, a bushel unit on a flower lot.
- End a zone plant or cut in a receipt with the zone id, stems, lot id, cut number and the rollup after, plus "Cut another zone".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone table: id, acres, stand, quality, next tool | yes | yes | no | Zone board table with field, zone, acres, weight, rows, cells, strip rows, stage, GDD, status, committed, quality and nutrient (`field-desk.tsx:725-880`) |
| Detail one zone | partial | yes | no | `get_zone_detail` is a specialist read tool reachable from the Zone board (`field-desk.tsx:657-658,1012-1025`); no per-row drilldown on the table |
| Create zones with count and acre tolerance | partial | yes | no | `createFieldZones` specialist tool (`advanced-systems.ts:2561-2648`); bounds `1..6` zones (`field-zones.ts:31-34`), tolerance `0.01 ac` (`:40`), ids `Z-01..Z-06` (`advanced-systems.ts:2576`); no guided setup form |
| Plant a zone with acre bounds and seed unit | partial | yes | no | `plant_field` accepts `zoneId` / `zones[]` (`field-work.ts:290-300`), but those inputs are plain strings/arrays with no zone picker (`:224-281`); plant form is curated for seed rate and variety (`action-fields.ts:528-552`) |
| Mixed-zone notice (zones disagree about crop) | partial | partial | no | `MIXED_FIELD_USE_ZONE_TOOL` redirects a heterogeneous field to zone tools (`crop-zones.ts:1587-1592`); the code has no player copy |
| Cut a zone: positive integer stems, unique lot, cut number, grade | partial | yes | no | Zone harvest gate with `ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED`, `ZONE_FAILED` (`crop-zones.ts:1238-1310`); lot id `L-<field>-<zone>-<crop>-Y<year>-cutN` (`:1406-1413`); final cut clears the zone stand (`:1449,1484-1489`) |
| Cut board per zone with the cut number and stand-open copy | no | no | no | No per-zone cut board; the harvest dialog is the whole-field form with optional zone args (`field-work.ts:645-681`); the stand card is field-level (`field-stand-card.tsx:573-590`) |
| Every lot shows zone id and cut number on its passport | yes | yes | no | Storage passport rows `Zone` and `Cut` (`lot-quality.ts:422-427`), backed by `zoneId` and `cutNumber` on the wire (`protocol.ts:1518`) |
| Units per zone, no bushel fallback | partial | yes | no | Zone lot unit is `bunch` for flowers, else stand unit (`crop-zones.ts:1413`); bushel-only outlets refuse flower lots (`market-sale-paths.ts:283-304`); the unit is not shown on the Zone board |
| Field rollup reconciles zones | partial | partial | no | Field history merges zoned years (`field-zones.ts:430-466`); the board shows weight share but no stem or bunch rollup and no difference chip |
| Second cut in every zone with parity | partial | partial | no | The engine allows repeat cuts per zone (`crop-zones.ts:1286-1310,1449`); no parity column or per-zone comparison surface |
| Zone alerts with zone and action | partial | partial | partial | `zoneBriefingAlerts` feeds the alert wall with a cause chain and enabling tool (`zone-observation.ts:40-55`); the Zone board shows no per-row alert |
| Receipt with rollup after | partial | partial | no | Generic receipt (`action-dialog.tsx:884-940`); no zone id, stems, cut number or rollup line |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists.

## Gaps

- **Zone creation is Manual-only.** `createFieldZones` is a specialist form (`advanced-systems.ts:2561-2648`); nothing in the guided flow offers `Split this field into zones`, though the bounds and tolerance are published (`field-zones.ts:31-40`).
- **Zone scope is a typed id.** `zoneId`, `zone_id`, `zones`, `zoneIds` are free-text schema properties (`field-work.ts:240-281`) with no zone entity options, exactly the id-typing the prompt forbids.
- **The board is a quality table, not a flower book.** It has no cut count, grade, lot id, unit or stand-open state per zone (`field-desk.tsx:725-880`), so the repeat-cut story lives only in the engine.
- **No rollup reconciliation.** Weight share is shown (`:770,807-809`), but no `zones sum to field` line with a signed difference or a `not yet reconciled` state.
- **No parity view.** The second cut of each zone cannot be compared with the first, and a zone-specific cause (pest, water, grade) is not attached to a difference.
- **No zone map.** The field is a table plus a strip overlay (`:880-1010`); there is no polygon view, though a table equivalent is the honest fallback the prompt asks for.
- **Zone alerts are detached from the rows.** They surface in the alert wall with a cause chain (`zone-observation.ts:40-55`), not beside the zone they name.
- **Zone codes lack player copy.** `ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED`, `ZONE_FAILED`, `MIXED_FIELD_USE_ZONE_TOOL` fall through to the generic de-underscored text (`language.ts:377-392`).
- **Setup mistakes surface late.** Acres over the field plus tolerance is refused at the tool call (`field-zones.ts:166`), not shown as a running remaining-acres readout while planning.

## Proposed UX

- **Zones view on the Field desk (not a new desk):** the zone table is the stable surface; a strip overlay and an optional polygon map are secondary.
- **Setup panel:** `Split into zones` with a count stepper bounded `1-6`, a pattern choice, a per-zone acres editor with `Remaining 4.2 ac` running beside it, and a live `Total 24.0 of 24.0 ac` line that turns amber past tolerance. A `Reconcile` action appears when the total is off.
- **Zone table:** one row per zone - id, acres, crop, stage, `Cut 2 of 4`, last grade, last lot id, unit badge (`bunches`), and a rollup footer `6 zones · 24.0 ac · 3,840 stems · 96 bunches`.
- **Rollup strip:** "Field: 6 zones, 24.0 acres, 3,840 stems cut, 96 bunches. Zones sum to 24.0 acres and 3,840 stems." with a green or amber difference chip, and `not yet reconciled` when a value is missing - never `0.0`.
- **Cut board (per selected zone):** stand fraction, expected stems, grade band, labour, the cut number (`Cut 2 of 4`), the lot id that will be minted, and `Cut this zone`. The confirm copy says `The zone stand stays open` unless this is the final cut, which says `This is the last cut; the zone stand closes`.
- **Parity column:** per zone, `Cut 1: 620 stems, B` vs `Cut 2: 590 stems, B`, with a cause chip (`water stress`, `pest`, `grade`) when the difference exceeds a band.
- **Zone alerts:** one line per alert under its zone row, with the zone id and the action; the same alert stays in the alert wall.
- **Empty state:** "No zones yet. Split the field into zones to plant and cut each separately; the total must match the field." with `Split this field` as the only primary.
- **Primary flow:** Field -> Zones -> split (or inspect) -> select a zone -> plant or cut -> read the receipt with the rollup -> compare the second cut.
- **Progressive disclosure:** the zone table is always visible; setup, cut board and parity are drawers.

## Data and server needs

- Publish per zone: crop, stage, cuts taken, expected cuts, last grade, last lot id, unit and stand-open state from the zoned stand (`crop-zones.ts:1286-1310`).
- Project the rollup with its sources and a signed difference, or an explicit `unreconciled` reason.
- Add zone entity options to the field-work forms (`zoneId`, `zones`) so ids are picked, not typed (`field-work.ts:240-281`).
- Surface `createFieldZones` in Guided with the bounds and the remaining-acres math (`field-zones.ts:31-40,166`).
- Carry the parity pair (last two cuts per zone) and a cause code from the zone detail projection.
- Add player copy for the zone codes (`language.ts`).
- Keep `redactSeeds` unchanged.

## Accessibility

- Keyboard path: Zones table row -> cut board -> preview -> confirm, focus trapped and restored (`action-dialog.tsx:217`).
- The map, if added, has a full table equivalent; no meaning lives only in polygon shape or colour.
- Units always: `3.2 acres`, `620 stems`, `grade B`, `lot L-F1-Z3-cut_flowers-Y1-cut2`, `cut 2`.
- Reduced motion stops map and strip transitions; the table is the stable surface.
- 8th-grade copy; "zone", "rollup", "provenance" and "cut number" are explained on first use.
- At 360 px the map falls back to the table and the cut board stacks with no horizontal overflow; rows and cut controls keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a field can be managed in parts; a lot is a tracked batch; a total should equal its parts.
- **Likely misconception:** that a zone cut is the same as a field harvest. The correction is the cut board showing the cut number and the stand staying open, plus the rollup that keeps zones distinct.
- **First success:** plant two zones, cut one, and see the rollup reconcile.
- **Teaching order:** the zone table, then per-zone planting, then per-zone cut and lot id, then the rollup, then repeat-cut parity.
- **Safe practice:** practice mode; zone setup is editable; a cut is confirmed.

## Usability risks

- **The rollup hides a zone** - prevention: the rollup expands to zone rows and flags any difference; recovery: the table sorted by difference.
- **Lots are merged at field level** - prevention: every lot carries its zone id and cut number; recovery: the lot passport (`lot-quality.ts:422-427`).
- **A bushel fallback converts a flower lot** - prevention: the unit is shown on every quantity and mismatches are refused; recovery: an honest unavailable state.
- **The second cut is assumed equal to the first** - prevention: a parity column with an explained cause; recovery: the zone detail.
- **A zone row is disabled with no reason** - prevention: an unplanted zone says `no stand - plant first` instead of greying out silently; recovery: the plant action on the same row.
- **A rollup difference shows zero when it is unknown** - prevention: `not yet reconciled`, never `0.0`; recovery: the reconcile action with rows expanded.

## Emotional experience and pacing

- **Before:** curiosity about the field as a system of parts.
- **During:** steady, detail-focused attention, with a satisfying click each time the rollup reconciles.
- **After:** confidence when zones and field agree; a precise concern when they do not.
- **Peak and ending:** the peak is a full second cut with all zones reconciling; the ending is the season's per-zone summary. Remove the feeling of opaque totals.

## Juice and feedback moments

- **Zone planted** (level 2): the row appears in the table and the polygon fills if the map is open; reduced motion: static row; sound: a soft stamp, opt-in.
- **Zone cut** (level 2): the stem count ticks into the zone row and a lot chip appears; reduced motion: final numbers; sound: a snip, opt-in.
- **Rollup reconciles** (level 3, milestone): the difference chip settles to zero with a check; reduced motion: static check; sound: a quiet chime, opt-in.
- **Parity mismatch** (level 2): the zone row holds with an amber cause note; reduced motion: static note; sound: one low note, opt-in.

## Open questions

- Do students think in zones naturally, or does the table need a short guided split first?
- Should each zone cut be a separate lot by default, or is a per-cut lot with zone provenance enough?
- How many zones are legible before the table should collapse into groups?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The zone count stays within the engine's bounds, and zone acres reconcile to the field with a running remaining-acres readout.
- [ ] Each zone cut produces a positive integer count, a unique lot id and a cut number.
- [ ] Every lot shows its zone id and cut number on its passport.
- [ ] No flower lot can be converted to or sold as a grain lot, and a bushel fallback is refused.
- [ ] The rollup strip reconciles zones to the field and shows any difference explicitly.
- [ ] A second cut is available in every zone, with parity or a stated zone-specific cause.
- [ ] Zone alerts name the zone and an action.
- [ ] No raw tool name, JSON or id appears on the zone table or cut board; zones and lots are picked from named rows.
- [ ] The rollup shows a difference as a signed number with a unit, or says `not yet reconciled` - never a silent zero.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the lot-integrity rule: a zone flower lot cannot be sold through the grain gate and a duplicate lot id is rejected.

## Core dependencies (out of scope)

- Zone count bounds, acre tolerance, per-zone yield factors and rollup rules are engine math (`field-zones.ts:31-40,80-90,166`); the UI displays them.
- Whether zone tools are available under the current ruleset is an engine/readiness question; the UI shows the lock and its reason rather than pretending the zones exist.
- Flower crop ids, bunch units and cut counters are catalog/engine truth (`flower-contract.ts:16-60`); a missing piece is an honest unavailable state.
- Lot-id uniqueness and invariants are engine authority (`crop-zones.ts:1406-1413`).
