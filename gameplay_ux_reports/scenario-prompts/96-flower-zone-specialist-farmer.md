# Flower-zone specialist farmer (per-zone cuts and lot integrity) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/96-flower-zone-specialist-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree has a real Zone board — a table of field, zone, acres, acre-weight, strip rows/cells, stand stage, GDD and status that explicitly reads "only values the observation publishes" (`src/_astro/src/components/game/field-desk.tsx:721-789`) — and the lot passport carries `cut ${lot.cutNumber}` (`src/_astro/src/game/lot-quality.ts:405-429`) while the engine mints a `-cutN` suffix (`src/farmbench/engine/crop-zones.ts:1391`). What is missing is the flower-specific layer: no per-zone cut board, no zone lot ids on the board, no field rollup reconciling stems/acres, no zone alerts with actions, and no zone map polygons (the table is the only surface). The honesty infrastructure is strong; the bookkeeping fantasy is not yet assembled.

## What the prompt asks for

- Enumerate zones before planting: ids, acres, soil and quality state, stands and next enabling tool.
- Set up zones within min/max count, unique ids, acres totalling the parent field within tolerance.
- Plant per zone with acre bounds, seed rate per acre, and a notice when zones disagree about what is planted.
- Cut per zone with a positive integer count, unique lot id, cut number and grade; roll up without collapsing stands.
- Keep stem/bunch units and quality per zone, with no bushel fallback or root-weight conversion.
- Keep lots traceable: a zone lot cannot be sold/consumed as a grain lot, duplicate ids rejected, provenance preserved.
- Compare repeat cuts across zones with parity or an explained zone-specific cause.
- Reconcile per-zone labour and revenue into ledger/NAV with invariants after Night and a year boundary.
- Show a deal before commitment: acres, expected stems, labour, lot-id format and cut number.
- End a zone plant/cut in an in-dialog receipt with stems, minted lot, cut number and rollup after.
- Show a signed rollup difference with a unit, or "not yet reconciled" — never a silent zero.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone enumeration: id, acres, quality, stage, GDD | partial | partial | no | Zone board table with Field/Zone/Acres/Weight/Rows/Cells/Stage/GDD/Status (`field-desk.tsx:721-789`); `zoneRows` reads only published values (`:558-645`) |
| Zone setup bounds and acre total | partial | partial | no | Zone board shows acres and weight share and zero-row strips (`field-desk.tsx:734,754-789`); no min/max count or remaining-acres readout |
| Per-zone planting with seed rate and disagreement notice | partial | partial | no | `plantZone` tool exists in engine; board shows stand stage but no "zones disagree" notice |
| Per-zone cut: count, unique lot, cut number, grade | partial | yes | no | Lot passport `cut ${lot.cutNumber}` (`lot-quality.ts:428-429`), engine `-cutN` suffix (`crop-zones.ts:1391`); no per-zone cut board |
| Stem/bunch unit preserved per zone | partial | yes | no | Grade/unit on lot rows (`florist-bench.tsx:220-276`); no zone-level unit badge |
| Lot traceability to zone; no grain conversion | partial | yes | partial | `cutNumber` and zone id published in projection (`protocol.ts:1591`, `observation.ts:540`); no zone lot on the board; grain gate is engine-side |
| Repeat-cut parity across zones | no | no | no | No parity column; stand card reports farm-level cuts only (`field-stand-card.tsx:575-590`) |
| Rollup strip reconciling zones to field | partial | no | no | Strip overlays carry `stripsReconcile` and `stripsUnavailable` (`field-desk.tsx:661-719`); no stem/acre total strip |
| Zone alerts with an action | partial | partial | partial | `get_zone_alerts` tool matched in `ZONE_TOOL` (`field-desk.tsx:658-659`); no zone alert list with actions |
| In-dialog receipt with rollup after | partial | partial | no | Generic step/preview/receipt stages (`action-dialog.tsx:115,476-506`); no zone lot or rollup lines |
| Deal before commitment | partial | partial | no | Preview digest/hash (`action-dialog.tsx:516-546`); no acres/stems/lot-format block; some tools uncancellable to preview (`:427-428`) |
| Honest unavailable state | yes | partial | no | Zone board caption "only values the observation publishes" and strip `unavailable` reason (`field-desk.tsx:756,713-715`) |
| Keyboard, table equivalent, 360 px | partial | partial | no | The board *is* a table (`:754-789`), giving a natural narrow-screen equivalent; dialog focus trap (`action-dialog.tsx:166`) |

## Gaps

- **No flower zone workspace.** The Zone board is a field-observation table (`:721-789`); there is no zone map of polygons, no per-zone cut board and no zone alerts with actions.
- **The rollup is a strip reconciliation flag, not a totals strip.** `stripsReconcile`/`stripsUnavailable` (`field-desk.tsx:661-719`) say whether strips reconcile, but nothing sums stems or acres across zones and shows a signed difference.
- **No zone lot on the board.** The table has no lot id or cut count column; the lot passport does carry `cut ${n}` (`lot-quality.ts:428-429`) and the engine mints `-cutN` (`crop-zones.ts:1391`), but the two surfaces never meet.
- **No parity or second-cut comparison.** `field-stand-card.tsx:575-590` reports farm-level cuts and GDD only.
- **No min/max count or remaining-acres control.** Setup is a Manual schema form with no guided bounds readout.
- **Teaching gaps.** No glossary entry for "zone", "rollup" or "provenance"; `hints.ts:6-51` and `tutorial.ts` have no zone branch.
- **Receipt/Escape limits.** Escape only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`).

## Proposed UX

- **One Zones view on the Field desk** (no new desk): the existing Zone board table stays the stable, accessible surface; add a map only as an optional visual layer whose polygons carry the same accessible names as their table rows.
- **Zone table (always visible):** keep Field/Zone/Acres/Weight/Rows/Cells/Stage/GDD/Status (`field-desk.tsx:760-789`) and add Cut count, Last grade and Last lot, each blank with "not published" when unavailable — never a zero.
- **Setup panel:** zone count integer within engine min/max, acres bounded to the parent field with a running remaining-acres readout, and a totals row that reconciles to the field.
- **Cut board:** selected zone's fraction, expected stems, grade band, labour, the lot-id format preview and `Cut (zone Z-3, cut 2)`. Confirm copy names the minted lot and the cut number; the receipt repeats them with the rollup after.
- **Rollup strip:** `Field: 6 zones, 24.0 ac, 3,840 stems cut, 96 bunches. Zones sum to 24.0 ac and 3,840 stems.` with a signed difference chip and a "not yet reconciled" state when unknown — reusing the existing reconcile flag (`field-desk.tsx:661-719`).
- **Zone alerts:** one line per alert naming the zone and an action, reusing the `get_zone_alerts` tool (`field-desk.tsx:658-659`).
- **Primary flow:** Field desk -> Zone board -> select zone -> Plant/Cut -> preview -> receipt -> rollup strip -> next zone. AI cockpit gets a zone job view with codes; Manual keeps the schema forms.

## Data and server needs

- Project per-zone cut count, last grade and last lot id onto `zoneRows` (`field-desk.tsx:511-645`) alongside the already-published acres/stage/GDD.
- Publish the exact lot-id format and zone/cut provenance (`protocol.ts:1591`, `observation.ts:540`) so the cut board can preview the minted id without inventing it.
- Publish zone count bounds, acre tolerance and a `not yet reconciled` rollup state; keep the existing `stripsReconcile`/`stripsUnavailable` flags (`field-desk.tsx:661-719`) as the trust anchor.
- Publish zone alerts with an enabling action; reuse `get_zone_alerts` rather than deriving them.
- Add glossary entries for zone, rollup and provenance on first use; keep `redactSeeds`.

## Accessibility

- Keyboard path: Field desk -> zone table row -> Cut board -> preview -> receipt, focus trapped and restored (`action-dialog.tsx:166,282-284`), visible dismiss because Escape is gated (`:262-271`).
- The table is the equivalent of any map polygon; no meaning lives only in shape or colour. Accessible name of a polygon matches its row (`Zone Z-3, 3.2 acres`).
- Units with tabular figures: `3.2 ac`, `620 stems`, `grade B`, `cut 2`, signed `+0.2 ac` differences; unknown reads "not yet reconciled", never `0.0`.
- At 360 px the Zone board is already a scrollable table (`field-desk.tsx:754`) and the Cut board stacks below with no horizontal page overflow; 44 px cut controls, axe clean.

## Player mental model and learnability

- **Prerequisites:** a field can be managed in parts; a lot is a tracked batch; a total should equal its parts.
- **Likely misconception:** a zone cut is a field harvest. Correction: the cut board shows the cut number and the stand staying open, plus the rollup keeping zones distinct (`lot-quality.ts:428-429`).
- **First success:** plant two zones, cut one, and see the rollup reconcile.
- **Teaching order:** zone map/table, per-zone planting, per-zone cut and lot, rollup, repeat-cut parity. Add glossary entries for zone/rollup/provenance.
- **Safe practice:** practice mode; zone setup editable; a cut confirmed.

## Usability risks

- **The rollup hides a zone** - prevention: rollup expands to zone rows and flags any difference; recovery: board sorted by difference.
- **Lots merged at field level** - prevention: every lot carries zone id and cut number (`protocol.ts:1591`); recovery: lot passport (`lot-quality.ts:405-429`).
- **A bushel fallback converts a flower lot** - prevention: unit shown on every quantity and mismatches refused; recovery: honest unavailable state.
- **Second cut assumed equal to first** - prevention: parity column per zone with an explained cause; recovery: zone detail.
- **A zone row disabled with no reason** - prevention: unplanted zone says "no stand - plant first"; recovery: plant action on the same row.
- **A rollup difference shown as zero when unknown** - prevention: "not yet reconciled", never 0.0; recovery: reconcile action with per-zone rows (`field-desk.tsx:713-715`).

## Emotional experience and pacing

- **Before:** curiosity about the field as a system of parts.
- **During:** steady detail-focused attention, a satisfying click each time the rollup reconciles.
- **After:** confidence when zones and field agree; precise concern when they do not.
- **Peak and ending:** a full second cut with all zones reconciling; the ending is the per-zone season summary. Remove opaque totals.

## Juice and feedback moments

- **Zone planted** (level 2): polygon fills with crop tint and table row appears; reduced motion: static polygon; sound: soft stamp, opt-in.
- **Zone cut** (level 2): stem count ticks into the zone row and a lot chip appears; reduced motion: final numbers; sound: a snip, opt-in.
- **Rollup reconciles** (level 3, milestone): difference chip settles to zero with a check; reduced motion: static check; sound: quiet chime, opt-in.
- **Parity mismatch** (level 2): zone row holds with an amber cause note; reduced motion: static note; sound: one low note, opt-in.

## Open questions

- Do students think in zones naturally, or does the map need a short guided split?
- Should each zone's cut be a separate lot by default, or a per-cut lot with zone provenance enough (`crop-zones.ts:1391`)?
- How many zones are legible before the table should collapse into groups?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Zone count stays within engine bounds and zone acres reconcile to the field.
- [ ] Each zone cut produces a positive integer, a unique lot id and a cut number.
- [ ] Every lot shows its zone id and cut number on its passport (`lot-quality.ts:428-429`).
- [ ] No flower lot is converted/sold as a grain lot and a bushel fallback is refused.
- [ ] The rollup strip reconciles zones to field and shows any difference explicitly.
- [ ] A second cut is available in every zone, with parity or a stated cause.
- [ ] Zone alerts name the zone and an action.
- [ ] No raw tool name, JSON or typed id appears on the Zone board or Cut board; zones and lots are picked from named rows.
- [ ] The rollup shows a signed number with a unit or "not yet reconciled" — never a silent zero.
- [ ] The desk is keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.
- [ ] A test names the lot-integrity rule: a zone flower lot cannot be sold through the grain gate and a duplicate lot id is rejected.

## Core dependencies (out of scope)

- Zone count bounds, acre tolerance, per-zone yield factors and rollup rules are engine math; the UI displays the published flags (`field-desk.tsx:661-719`).
- Zone tool availability is an engine/readiness question; the view shows the lock and reason rather than pretending zones exist.
- Flower crop ids, stem units and cut counters are catalog/engine truth (`crop-zones.ts:1284-1391`); a missing piece is an honest unavailable state.
- Lot-id uniqueness and invariants are engine authority; the UI never computes its own id.
