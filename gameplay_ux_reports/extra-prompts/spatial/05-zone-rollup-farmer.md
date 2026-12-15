# Zone-rollup farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/05-zone-rollup-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Zone board shows per-zone acres, weight share, strip rows and cells, settled quality and burn-adjusted nutrient quality, and the Finance desk reconciles NAV into labelled buckets (`field-desk.tsx:720-1031`, `finance-plan.ts:441-489`), but zone values never reach NAV and no zone action previews its field-quality or NAV delta.

## What the prompt asks for

- The whole chain visible before acting: per-zone soil and crop state, zone acreage, field quality and the NAV breakdown.
- Zone quality weighted by worked area or acreage, not a plain average of cells.
- Uneven zones respected: a small high-quality zone cannot outweigh a large low-quality one.
- Zone crop value connected to scoring and shown in NAV, not an unused reader.
- Cause and effect: changing one zone moves field quality and NAV by the weighted amount in the same season.
- Honesty: an empty zone is neutral, and an unavailable zone reading is never shown as zero.
- A season report with pass, fail or unavailable for weighting, zone value and settlement.
- A zone list and quality chips, a field quality gauge, a Holdings NAV breakdown and a Rollup evidence card.
- Sort control ("weight share", "acres", "quality") with the current sort and direction visible.
- A treatment picker valid for the zone's crop, with cost and affected acres beside each option.
- Before commitment: "Harvesting Zone B raises field quality by 0.8 and NAV by about $1,240", with the estimate labelled.
- After commitment: settled values - "Field quality 71.2 (+0.8). NAV $184,300 (+$1,180)."
- Warnings such as "Zone A is 4% of the field; its high quality cannot outweigh Zone C's 60%."
- Never hide an unused zone value, an empty zone, or an unavailable zone reading.
- A deal block (quality delta, NAV delta, cost, weight share) and an in-dialog receipt with "Compare" and "Close".
- Progression from a single-zone field to multi-zone fields, then NAV contribution, the uneven-zone comparison and the evidence card.
- Recovery for a zone unavailable until day close, a crop-less zone, an unchanged field quality and a missing NAV zone value.
- A crew that harvests zone by zone, with each zone listed once and the settlement repeating the list.
- Accessibility: number plus word plus shape, weight share as a percentage with acres, keyboard zone rows, a table view, reduced motion, and a first-use definition of "rollup".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone list with acres and weight share | yes | no | no | `field-desk.tsx:753-855`; weight share computed at `631-633`; shown `806-810`; source data `zoneRows` `557-655` |
| Settled zone quality | yes | no | no | `field-desk.tsx:842-846` from `qDayByZone` (`protocol.ts:3659-3660`); also `grid-telemetry.tsx:498-527` with acreage-weighted bars |
| Burn-adjusted nutrient quality per zone | yes | no | no | `field-desk.tsx:847-851`, `nutrientQByZone` (`protocol.ts:3683-3684`) |
| Strip rows and cells per zone | yes | partial | no | `field-desk.tsx:811-825`, overlay `867-954`; `grid-telemetry.tsx:843-959`; `get_grid_status` strips (`grid.ts:126-129`) |
| Field quality gauge | partial | no | no | `qDay` is a table cell and a percentage (`grid-telemetry.tsx:441-445`); there is no gauge with a "by acres" label at field level |
| Weighted-mean claim | partial | no | no | "field quality is weighted by acres" (`field-desk.tsx:747-751`, `963`) and "acreage-weighted" (`grid-telemetry.tsx:501`); the weighting itself is engine-side and not inspectable |
| Uneven-zone comparison | no | no | no | No compare control; the table is sorted by field then weight share only (`field-desk.tsx:649-654`) |
| Sort control | no | no | no | Sort order is fixed in code (`field-desk.tsx:649-654`); no select exists |
| Zone crop value in NAV | no | no | no | NAV buckets come from finance and NAV-like records (`finance-plan.ts:441-489`, `finance-desk.tsx:754-784`); no zone or crop-value bucket is derived from zones |
| Change one zone with previewed quality/NAV delta | no | no | no | The preview stage is generic (`action-dialog.tsx:467-505`); no zone action projects field quality or NAV |
| Treatment picker per zone | partial | partial | no | Generic product/treatment inputs exist (`action-fields.ts:544-562`); no zone-scoped picker with cost and acres |
| Empty zone neutral | yes | no | no | `field-desk.tsx:857-866`, `943-949`; "no cells" badge `812-818`; protocol `neutral` (`protocol.ts:3583-3584`) |
| Unavailable never zero | yes | partial | no | `field-desk.tsx:842-851` prints "not settled"/"not published"; `grid-telemetry.tsx:523-527` says per-zone quality not published yet |
| Rollup evidence card | partial | no | no | `season-recap.ts:589-756` has Grid world, checksums, day close and zone strips; no weighting, zone value or NAV rows |
| In-dialog receipt with Compare | partial | partial | no | Generic receipt `action-dialog.tsx:883-980` has no Compare or previous values |

Legend: yes = the surface carries the requirement today; partial = some published value or a generic surface exists but the requirement's core interaction is missing; no = no player-facing affordance.

## Gaps

- Zone value stops at quality: no zone contributes a crop value to NAV, and the NAV ledger has no "quality affects value" line (`finance-plan.ts:441-489`, `finance-desk.tsx:774-784`).
- There is no preview of the effect of acting on a zone; the player cannot see "field quality +0.8, NAV +$1,240" before a treatment or harvest (`action-dialog.tsx:467-505`).
- The weighting is asserted, not demonstrated: no comparison drawer puts a small high-quality zone beside a large low-quality one, and no weight-share arithmetic is shown beyond a single percentage (`field-desk.tsx:806-810`).
- There is no sort control; the fixed sort by field then weight share (`field-desk.tsx:649-654`) cannot be changed by the player.
- The zone table is wide (twelve columns) and horizontally scrolled inside `max-h-80` (`field-desk.tsx:753-755`); at 360 px it does not stack into name/acres/share/contribution rows.
- The field quality gauge is missing; the settled mean appears only as a table percentage (`grid-telemetry.tsx:441-445`).
- The evidence card has no weighting, zone value, NAV or settlement rows; a missing zone value is not represented there (`season-recap.ts:589-756`).
- Zone provenance exists on harvested lots (`protocol.ts:1510-1512`) but is not read back into the zone card, so the chain from zone to lot value is broken in the UI.
- The treatment path is not zone-aware in the dialog: zone scope is a free-text id (`field-work.ts:240-281`) with no zone picker (`entity-choices.ts:38-178`).

## Proposed UX

- **Zone table with a sort select:** name, acres, cells, quality, weight share, contribution, nutrient; a select for "weight share | acres | quality" with direction visible. Default to weight share descending.
- **Weighted field gauge:** a large field-quality number with "weighted by acres" and a small stacked bar showing each zone's share, so the weighting is visible, not just claimed.
- **Uneven-zone comparison:** a two-column card, "Small zone 4% · quality 82" versus "Large zone 60% · quality 58", with the resulting field mean and a sentence explaining the pull.
- **Zone contribution inspector:** open a zone to see its cells, its mean and its share of the field mean; the strip overlay already has the geometry (`field-desk.tsx:867-954`).
- **Action preview for a zone:** treatment or harvest shows field-quality delta, NAV delta, cost and weight share together, with the delta dotted-underlined and labelled "estimate".
- **Receipt:** previous and new zone mean, field quality and the NAV line side by side, with "Compare" and "Close".
- **NAV breakdown:** add a crop-value line per zone (or per crop) with a note "quality affects value", and show a residual pass/fail badge (the pattern already exists at `finance-desk.tsx:1317-1324`).
- **Progressive disclosure:** start with one zone and a simple bar; multi-zone fields then the zone table; NAV contribution and the comparison last.

## Data and server needs

- Publish per-zone crop value or a zone-to-NAV contribution so the NAV line can be attributed; today `NavBreakdownView` is a plain record (`protocol.ts:177`).
- Include a field-quality and NAV projection in the preview for zone-scoped actions, or a dedicated preview field the zone card can read.
- Publish the weighting basis (worked area versus acreage) and the per-zone weight the engine used, so the UI can show the share as engine truth rather than recomputing acres/field acres (`field-desk.tsx:631-633`).
- Carry zone provenance from harvest lots into the zone card (`protocol.ts:1510-1512` already records it).
- Add a zone choice source for the dialog (id, acres, share, crop) so `zoneId`/`zones` can be picked (`field-work.ts:240-281`).
- Add Rollup evidence rows (weighting, zone value, field quality, NAV, settlement) to the season recap projection.

## Accessibility

- Quality needs a number plus a word plus a shape, never colour alone; the current zone quality is a plain percentage (`field-desk.tsx:842-846`).
- Weight share is a percentage with acres beside it; the table does this, but only after horizontal scroll on narrow screens.
- Keyboard: zone rows must be focusable and the comparison drawer reachable; the table rows are not interactive today.
- A table view must offer the same data without the gauge; the table already is the primary view, so the gauge needs the text equivalent.
- Reduced motion settles the gauge without a sweep; sound is opt-in.
- At 360 px the zone table must stack (name, acres, share, contribution) with no horizontal overflow; currently it is `overflow-auto` (`field-desk.tsx:753-755`).
- Axe: the zone table already has a caption and scoped headers (`field-desk.tsx:754-795`); the new gauge and contribution inspector still need labels, and the gauge's accessible name must read "Field quality 71.2, weighted by acres".
- "Rollup" needs a first-use explanation ("how the field average is built from zones"); there is no glossary entry for it (`glossary.ts:982-1000` covers layer, headland, zone strip only).

## Player mental model and learnability

- **Prerequisites:** the student knows a field has zones of different sizes and that an average can be unfair.
- **Likely misconception:** "All zones count equally." The correction is the weight-share column and the uneven-zone comparison.
- **First success:** seeing a small zone's quality barely move the field gauge.
- **Teaching order:** zone cards, weight share, field gauge, NAV, then comparison.
- **Safe practice:** a practice field where every change is previewed before commit.

## Usability risks

- **An arithmetic mean is read as field quality** - prevention: a "weighted by acres" label and weight shares; recovery: open the breakdown.
- **A small zone dominates visually** - prevention: zone card size scales with acres; recovery: sort by weight.
- **Trust risk: NAV changes without a matching zone change** - prevention: NAV breakdown lines per zone; recovery: the evidence card.
- **An empty zone skews the mean** - prevention: a neutral empty state; recovery: check the zone geometry.
- **A zone shows quality 0 because the reading is missing** - prevention: "unavailable" with the last known date; recovery: re-open after the day closes.
- **The NAV delta looks settled while it is an estimate** - prevention: an "estimate" label with a dotted underline on the preview; recovery: the journal receipt shows the settled values.

## Emotional experience and pacing

- **Before:** curiosity about the field's weakest part.
- **During:** reading the zone table and comparing contributions.
- **After:** confidence when the numbers reconcile; suspicion when they do not.
- **Peak and ending:** the uneven-zone comparison is the peak; the ending is a NAV line you can explain. Remove the feeling that averages hide things.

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
- [ ] Zone quality, acres and weight share are bounded numbers with units, and the sort control is a select with a visible current value.
- [ ] The deal (field-quality delta, NAV delta, cost) is visible before a zone action commits, and the result ends in a receipt with the settled values.
- [ ] No zone id, cell index or raw field name appears on the zone card or the NAV breakdown; ids live in a details disclosure.
- [ ] At 360 px the zone table has no horizontal overflow, the controls are 44 px, and axe is clean on the field card.
- [ ] A test names the behaviour: halving a zone's acres halves its weight share and its pull on field quality.

## Core dependencies (out of scope)

- Cell quality, zone weighting and NAV scoring are engine-owned; the UI displays them.
- The zone geometry that defines acreage is engine-owned.
- A zone-to-NAV contribution needs an engine or scoring projection; the UI cannot invent the split.
- Missing values keep an honest unavailable state rather than a UI estimate.
