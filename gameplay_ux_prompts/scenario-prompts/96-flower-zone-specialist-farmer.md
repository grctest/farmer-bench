# Flower-zone specialist farmer (per-zone cuts and lot integrity) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/96-flower-zone-specialist-farmer.md`. Focus: the Guided Farm experience of managing a bloom field as zones - each zone planted, cut, graded and lot-tracked on its own, then rolled up to the field without losing anything.

## Player fantasy

You see your flower field not as one block but as a set of zones, each with its own soil, its own stand and its own cut count. You walk the rows zone by zone, and at the end of the day the field total is exactly the sum of what you did in each zone - no lost stems, no merged lots, no bushel that snuck into a bunch count. The fantasy is clean bookkeeping in the dirt.

## Goals

- **Enumerate the zones before planting**: zone ids, acres, soil and quality state, current stands, and the next enabling tool - for every zone.
- **Set up zones that add up**: within the min and max zone count, unique ids, and zone acres that total the parent field within tolerance.
- **Plant per zone honestly**: acre bounds respected, seed per acre in the right unit, and a clear notice when zones disagree about what is planted.
- **Cut per zone and attribute every stem**: each zone returns a positive integer count, a unique lot id, a cut number, and a grade - and a field rollup that does not collapse distinct zone stands.
- **Keep units and quality per zone**: a stem or bunch unit preserved per zone, no bushel fallback, no root-weight conversion for a flower lot.
- **Keep lots traceable**: a zone lot cannot be sold or consumed as a grain lot, duplicate ids are rejected, and the field rollup keeps provenance.
- **Compare repeat cuts across zones**: a second cut in every zone, with parity or an explained zone-specific cause.
- **Reconcile and repeat**: per-zone labor and revenue into the ledger and NAV, invariants after Night and a year boundary.

## Where it appears

- **Guided Farm:** a Zones desk (or a zones view on the field) with a **Zone map** of the field split into polygons, a **Zone table** (id, acres, stand, cut count, grade, lot ids), a **Cut board** per zone, and a **Rollup strip** that reconciles zones to the field. Suggestion cards, journal and inbox.
- **Manual:** the zone and crop tools - `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, `createFieldZones`, `plantZone`, `harvestZone` - as schema-driven forms with zone pickers. Brief here.
- **AI cockpit:** a zone job view listing zone creation, planting, cuts and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the Zone map and table: which zones are planted, which are ready to cut, any alert, and the rollup difference.
2. **Choose** a zone and a move: plant, cut, grade, or adjust.
3. **Confirm** after a preview: acres, seed or stems expected, labour, the lot id that will be minted, and the zone's cut number.
4. **See** the result: the zone row updates, a lot appears with its zone provenance, and the rollup reconciles.
5. **Plan** the next zone's cut or the second cut on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read zones | Zones desk | - | Zone ids, acres, stands, cut counts, grades |
| Detail one zone | Zone map > polygon | Zone | Soil, stand, history, alerts for that zone |
| Create zones | Zones desk > Setup | Count, pattern, acres | Zones within min/max, totaling the field |
| Plant a zone | Zone row > Plant | Crop, seed rate | Stand created in that zone only |
| Cut a zone | Zone row > Cut | Fraction | Positive integer stems, a unique lot id, a cut number |
| Grade a zone lot | Zone lot > Grade | Lot | Grade per zone lot |
| Read rollup | Rollup strip | - | Zone sum versus field total and any difference |
| Read alerts | Zone alerts | - | Per-zone warnings with an action |

- **Pickers over ids:** zones are chosen from the Zone table rows and map polygons by id, acres and crop, and lots by their zone id and cut number - a typed zone id is never required.
- **Bounded numbers:** zone count is an integer within the engine's minimum and maximum, zone acres are bounded to the parent field with a running remaining-acres readout, the cut fraction is a percentage, and seed rate carries its per-acre unit and a crop-guide default.

## Screens and panels

- **Zone map:** the field as a set of polygons, each labeled with its zone id and acres, tinted by stand stage and outlined when it has an alert; hovering shows the cut count.
- **Zone table:** one row per zone - id, acres, crop, stage, cuts taken, last grade, last lot id - sortable, with a totals row that reconciles to the field.
- **Cut board:** the selected zone's stand fraction, expected stems, grade band, labour, and the cut button with the cut number.
- **Rollup strip:** "Field: 6 zones, 24.0 acres, 3,840 stems cut, 96 bunches. Zones sum to 24.0 acres and 3,840 stems." with a green or amber difference chip.
- **Zone alerts:** one line per zone alert with the zone id and the action.
- **Empty state:** "No zones yet. Split the field into zones to plant and cut each separately; the total must match the field."

## Feedback and consequences

- **Before commitment:** zone acres, seed or stems expected, labour, the lot id format, and the cut number.
- **After commitment:** "Cut zone Z-3: 620 stems, grade B, lot FL-Z3-C2"; "Rollup: 6 zones, 3,840 stems - matches field"; "Zone Z-5 has 3.2 acres; zone total exceeds field by 0.2 acres".
- **Warnings:** zone acres out of tolerance; two zones planted to different crops; a cut in a zone with no stand; a lot id collision; a bushel unit on a flower lot.
- **Never hide:** which zone a lot came from, the cut number, or a rollup difference.
- **In-dialog receipt:** a zone plant or cut ends in place with the zone id, stems as a positive integer, the minted lot id, the cut number and the rollup after - with "Cut another zone".
- **Deal visible before commitment:** the cut board shows the zone, acres, expected stems, grade band, labour and the lot-id format before the cut, and states the rollup difference as a number if the cut would push the field out of reconciliation.

## Progression and unlocks

- **New player:** one field, two zones, one cut each.
- **Mid game:** a second cut in every zone, grade comparison, and a rollup that must reconcile.
- **Later:** many zones with different crops, per-zone alerts, and a year-boundary recap of zone parity.

## Failure and recovery

- "Zone acres exceed the field by 0.2; adjust a zone or the field." -> the zone table with an edit action.
- "Zone Z-4 has no stand to cut." -> the plant action.
- "Cut count must be a positive integer; you entered 0." -> the input with the rule.
- "Lot FL-Z3-C1 already exists; this cut would reuse it." -> a new cut number suggestion.
- "This lot is a flower lot; the grain sale gate rejects it." -> the flower channel.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Cutting each zone is a work order; the crew panel shows which zone each worker is bound to and what is queued.
- Zone carry-over resumes an unfinished zone cut before starting another.
- No automation hides a zone: every zone's cut is attributable.

## Accessibility and comfort

- Full keyboard path: Zones desk -> zone table row -> cut board -> confirm; focus is trapped and restored.
- The zone map has a full table equivalent; no meaning lives only in polygon shape or color.
- Units always: "3.2 acres", "620 stems", "grade B", "lot FL-Z3-C2", "cut 2".
- Reduced motion stops map transitions; the table is the stable surface.
- 8th-grade copy; "zone", "rollup", "provenance" and "cut number" are explained on first use.
- At 360 px the Zone map falls back to the Zone table and the Cut board stacks with no horizontal overflow; zone rows and cut controls keep 44 px targets.
- Axe is clean (no serious/critical) on the Zones desk with the cut dialog open, and each map polygon's accessible name matches its table row ("Zone Z-3, 3.2 acres").

## Player mental model and learnability

- **Prerequisites:** a field can be managed in parts; a lot is a tracked batch; a total should equal its parts.
- **Likely misconception:** that a zone cut is the same as a field harvest. The correction is the cut board showing the cut number and the stand staying open, plus the rollup that keeps zones distinct.
- **First success:** plant two zones, cut one, and see the rollup reconcile.
- **Teaching order:** the zone map, then per-zone planting, then per-zone cut and lot id, then the rollup, then repeat-cut parity.
- **Safe practice:** practice mode; zone setup is editable; a cut is confirmed.

## Usability risks

- **The rollup hides a zone** - prevention: the rollup expands to zone rows and flags any difference; recovery: the zone table sorted by difference.
- **Lots are merged at the field level** - prevention: every lot carries its zone id and cut number; recovery: the lot passport.
- **A bushel fallback converts a flower lot** - prevention: unit shown on every quantity and mismatches refused; recovery: an honest unavailable state.
- **The second cut is assumed to equal the first** - prevention: a parity column per zone with an explained cause; recovery: the zone detail.
- **A zone row disabled with no visible reason** - prevention: an unplanted zone says "no stand - plant first" instead of greying out silently; recovery: the plant action on the same row.
- **A rollup difference shown as zero when it is unknown** - prevention: an unreconciled rollup reads "not yet reconciled", never 0.0; recovery: the reconcile action with the per-zone rows expanded.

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
- [ ] No raw tool name, JSON or id appears on the Zone table or Cut board; zones and lots are picked from named rows.
- [ ] A zone cut is a positive integer, mints a unique lot id carrying the zone and cut number, and its receipt shows the rollup after.
- [ ] The rollup shows a difference as a signed number with a unit, or says "not yet reconciled" - never a silent zero.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the lot-integrity rule: a zone flower lot cannot be sold through the grain gate and a duplicate lot id is rejected.

## Core dependencies (out of scope)

- Zone count bounds, acre tolerance, per-zone yield factors and rollup rules are engine math; the UI displays them.
- Whether zone tools are available under the current ruleset is an engine/readiness question; the UI shows the lock and its reason rather than pretending the zones exist.
- Flower crop ids, stem units and cut counters are catalog/engine truth; a missing piece is an honest unavailable state.
- Lot-id uniqueness and invariants are engine authority.
