# Zone-rollup farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/05-zone-rollup-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Zone board publishes per-zone acres, weight share, settled quality, strip rows/cells, crop stage and GDD in one table, explicitly says "field quality is weighted by acres", and marks zero-acre and zero-cell zones neutrally (`src/_astro/src/components/game/field-desk.tsx:511-640`, `726-979`). The grid drawer repeats quality as acreage-weighted bars (`src/_astro/src/components/game/grid-telemetry.tsx:499-528`), and the layer inventory carries units. What is missing is the arithmetic conversation with money: there is no per-zone crop value in the NAV breakdown, no estimate-versus-settled field/NAV delta preview before a zone action, and no side-by-side uneven-zone comparison. The numbers are legible; their contribution to value is not.

## What the prompt asks for

- Per-zone soil and crop state, zone acreage, field quality and NAV breakdown visible before acting.
- Zone quality weighted by worked area or acreage, not a plain cell average.
- A small high-quality zone unable to outweigh a large low-quality one.
- Zone crop value reaching scoring and appearing in NAV rather than an unused reader.
- Changing one zone moving field quality and NAV by the weighted amount in the same season.
- Empty zones neutral and unavailable readings never shown as zero.
- A season evidence card with pass, fail or unavailable for weighting, zone value and settlement.
- A zone table with sort control, zone detail, an uneven-zone comparison and a NAV breakdown.
- A treatment picker valid for the zone's crop with cost and affected acres beside each.
- A preview showing field-quality and NAV deltas, labelled estimate, and an in-dialog receipt with settled values.
- Keyboard table navigation, quality as number plus word plus shape, and 360 px stacking.
- No zone id or cell index on the player surface; ids in a details disclosure.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone list with acres and quality | yes | yes | no | `src/_astro/src/components/game/field-desk.tsx:754-857` (field, zone, acres, weight, quality, nutrient); opened via `src/_astro/src/components/game/office-dialog.tsx:267` |
| Acreage-weight share | yes | partial | no | `field-desk.tsx:632-634` computes `weightSharePct`; rendered at `807-811`; caption at `748-752` says field quality is weighted by acres |
| Settled zone quality | yes | yes | no | `field-desk.tsx:843-847`; lookup at `grid-telemetry.tsx:170-178`; source `src/_elysia/app/src/protocol.ts:4135-4136` |
| Uneven-zone visual sizing | partial | no | no | Weight column and header text exist (`field-desk.tsx:748-752`), but zone cards are table rows of equal height, not sized by acres |
| Field quality gauge | partial | no | no | Per-zone quality bars exist (`grid-telemetry.tsx:290-312`, `499-528`); there is no single large field-quality gauge with a "weighted by acres" label |
| Zone strip rows/cells and zero-row neutrality | yes | partial | no | `field-desk.tsx:811-826`, `858-867`; zero-cell zones labelled "no cells" and explained as contributing nothing |
| Empty / unavailable zone state | yes | partial | no | `field-desk.tsx:844-852` prints "not settled"/"not published" rather than 0; `956-960` handles zero-acre zones |
| NAV headline | yes | yes | no | `src/_astro/src/components/game/farm-summary.tsx:224-226`; `src/_astro/src/game/season-recap.ts:210` |
| Per-zone crop value in NAV | no | no | no | `src/_astro/src/game/finance-plan.ts:443-476` builds NAV from asset/liability buckets; `src/_astro/src/components/game/finance-desk.tsx:1432-1445` has no zone rows |
| Field/NAV delta preview before action | no | no | no | Dialog preview is generic changed sections and a digest (`src/_astro/src/components/game/action-dialog.tsx:506-555`); no zone-scoped estimate |
| In-dialog receipt with settled values | partial | partial | no | Receipt stage exists (`action-dialog.tsx:1061-1129`) but carries money lines, not zone mean/field quality/NAV lines |
| Treatment picker valid for crop | no | no | no | `src/_astro/src/game/entity-choices.ts:39-110` has no zone or treatment source; `action-fields.ts` has no zone-scoped treatment field |
| Sort / compare zones | no | no | no | The zone table is unsorted and has no compare control (`field-desk.tsx:754-857`) |
| Evidence rows for weighting and zone value | partial | no | no | `src/_astro/src/game/season-recap.ts:623-792` has Zone strips and Layer inventory; no weighting or NAV-per-zone row |

## Gaps

- **NAV is not connected to zones.** NAV is computed from asset/liability buckets (`finance-plan.ts:443-476`) and rendered as a total (`finance-desk.tsx:1432-1445`); no zone crop value line exists, so the prompt's core "zone value reaches NAV" is unobservable.
- **No preview of the weighted delta.** A treatment or harvest acts through the generic dialog (`action-dialog.tsx:506-555`), which shows a state digest, not "field quality +0.8, NAV ≈ +$1,240" with an estimate label.
- **No single field-quality gauge.** The grid drawer shows per-zone bars (`grid-telemetry.tsx:499-528`) but no headline weighted mean with a label and word, so the "small zone barely moves the gauge" first success cannot happen.
- **No sort or compare.** `field-desk.tsx:754-857` is a fixed table; there is no select for weight share/acres/quality and no two-zone comparison view.
- **Equal-size rows undercut the mental model.** Weight share is a number in a column (`field-desk.tsx:807-811`), not a visual size; a large low-quality zone and a small high-quality zone look identical in the table.
- **No treatment picker with cost and affected acres.** `entity-choices.ts:39-110` exposes fields, herds and housing only, and `action-fields.ts` has no zone-scoped treatment family.
- **Layer names remain raw.** `grid-telemetry.tsx:988-1028` shows engine names like `nitrogenKgHa`; units are inferred by suffix (`layerUnit`, `224-234`), which is a trust risk when a name has no unit.
- **Evidence states are coarse.** `season-recap.ts:11-23` offers `reported`/`not reported`, so a weighting or zone-value row cannot carry a real pass/fail verdict.

## Proposed UX

- **Zone board upgrade:** add a large field-quality gauge with "weighted by acres" and a word ("fair 71"), keep the existing table (`field-desk.tsx:754-857`), and add a sort select whose current value is always visible. Size a zone's strip band by its weight share, reusing the overlay at `field-desk.tsx:868-955`.
- **Uneven-zone comparison:** a two-zone view with quality, acres, weight share and contribution side by side plus the sentence "Zone A is 4% of the field; it cannot outweigh Zone C's 60%".
- **Zone detail drawer:** cells, mean, share of field quality and settled strip rows, with the existing zero-row explanation (`field-desk.tsx:858-867`) kept visible.
- **NAV breakdown:** reuse the finance desk's NAV panel (`finance-desk.tsx:1432-1445`) and add a per-zone crop-value section sourced from the zone application/quality data; if the engine does not publish it, show "Zone value unavailable — not published" rather than $0.
- **Act from a zone:** a treatment picker valid for the zone's crop, each option with cost and affected acres, built on the schema-driven form and curated field metadata (`src/_astro/src/game/action-fields.ts:22-27`).
- **Deal preview:** field-quality delta, NAV delta, cost and weight share in one block, with "estimate" dotted-underlined; Apply disabled when the zone reading is unavailable with the reason beside it.
- **Receipt:** reuse `action-dialog.tsx:1061-1129` to keep the zone mean, field quality and NAV line beside the previous values, with "Compare" and "Close".
- **Evidence card:** add weighting, zone value, field quality, NAV and settlement rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).
- **NAV line semantics:** each zone crop value is marked settled or estimated with the same distinction the money sections already use (`season-recap.tsx:196-211`); an unavailable zone value reads "not published", never $0, and the total says whether it includes an estimate.
- **Compare states:** the two-zone view shows a neutral dash for a zone with no crop and prints "No cells in this zone — it contributes nothing to the mean" rather than a blank cell; weight shares are visible on both sides so the comparison is about contribution, not raw quality.
- **Act-from-zone prefill:** the treatment dialog arrives with the zone already selected from the zone card, so no id is typed; cost and affected acres sit beside each option and the current field quality/NAV stay visible while the player decides.
- **Sort persistence:** the zone-table sort key and direction survive a round trip to the zone detail and back; the current value is always printed in the select label, following the state-preservation expectation for hub-and-spoke navigation.
- **AI cockpit:** job detail shows rollup calls, returned values and the NAV delta, read-only and level 0-1. No count-up in this mode.

## Data and server needs

- Publish zone crop value and its contribution to NAV per field/zone; current NAV comes from asset/liability buckets (`src/_elysia/app/src/protocol.ts` NAV types; `src/_astro/src/game/finance-plan.ts:443-476`).
- Publish a before/after field-quality and NAV delta in the dry-run preview, or a dedicated preview payload the dialog can read; `src/_elysia/app/src/protocol.ts:4652-4668` has no such projection.
- Publish the weighting rule (worked area vs acres) explicitly so the UI can label it honestly; today the dashboard asserts "weighted by acres" in copy (`field-desk.tsx:748-752`) from `qDayByZone` (`protocol.ts:4135-4136`).
- Publish per-zone crop and stage as first-class fields, not parsed from a generic record (`field-desk.tsx:604-639`).
- Publish a zone choice source with name, acres, share and valid treatments so ids need not be typed (`entity-choices.ts:39-110`).
- No personal data is involved; zone ids belong in a details disclosure with copy, not as bare labels.

## Accessibility

- Quality is a number plus a word plus a shape, never colour alone; `qualityWord` is already used in the grid drawer (`grid-telemetry.tsx:701`) and can drive the gauge label.
- Weight share is a percentage with acres beside it; the existing table already does this (`field-desk.tsx:804-811`).
- Keyboard moves through zone rows and a table view offers the same data without the gauge; the current table is focusable but has no sort keyboard path.
- Reduced motion settles the gauge without a sweep; existing reduced-motion CSS is at `src/_astro/src/styles/global.css:216-235`.
- "Rollup" gets a first-use explanation: "how the field average is built from zones".
- At 360 px the zone table becomes stacked rows (name, acres, share, contribution); today `field-desk.tsx:754` uses `overflow-auto`, so the new layout needs explicit reflow.
- Axe-clean on the field card and zone detail; the gauge's accessible name reads "Field quality 71.2, weighted by acres", matching visible content.

## Player mental model and learnability

- **Prerequisites:** the student knows a field has zones of different sizes and that a plain average can be unfair.
- **Likely misconception:** "All zones count equally." The weight-share column and uneven-zone comparison correct it.
- **First success:** seeing a small zone's high quality barely move the field gauge.
- **Teaching order:** zone cards, weight share, field gauge, NAV, comparison.
- **Safe practice:** a practice field where every change is previewed before commit; the practice badge exists (`src/_astro/src/components/common/session-list.tsx:52-56`).

## Usability risks

- **An arithmetic mean is read as field quality** - prevention: "weighted by acres" label and weight shares (`field-desk.tsx:748-752`); recovery: open the breakdown.
- **A small zone dominates visually** - prevention: size zone bands by acres and offer sort by weight; recovery: switch the sort.
- **Trust risk: NAV changes without a matching zone change** - prevention: per-zone NAV lines in the breakdown; recovery: the evidence card.
- **An empty zone skews the mean** - prevention: neutral empty state (`field-desk.tsx:956-960`); recovery: check zone geometry in the strip table.
- **A zone shows quality 0 because the reading is missing** - prevention: "not settled"/"not published" text (`field-desk.tsx:843-852`); recovery: re-open after the day closes.
- **The NAV delta looks settled while it is an estimate** - prevention: dotted "estimate" on preview; recovery: settled values in the journal receipt.

## Emotional experience and pacing

- **Before:** curiosity about the field's weakest part.
- **During:** reading the zone table and comparing contributions; keep this surface calm (level 0-1).
- **After:** confidence when the numbers reconcile; suspicion when they do not.
- **Peak and ending:** the uneven-zone comparison is the peak; the ending is a NAV line you can explain. Remove the feeling that averages hide things.

## Juice and feedback moments

- **Zone inspected** (level 1): the zone's strip lifts slightly; reduced motion: an outline; sound: none.
- **Field gauge settles** (level 2): the needle moves and the number counts to the settled value; reduced motion: final value; sound: one soft tick.
- **NAV milestone** (level 3): a ledger line stamps with the delta; reduced motion: static; sound: a coin, opt-in. Reserve for rare, earned value changes only.

## Open questions

- Should weight share be visible to new players or only on demand?
- Is NAV per zone motivating or overwhelming at 360 px?
- Which words for quality map cleanly to the 0-1 numbers, and do students read them correctly?
- Can the engine publish a zone-value component, or must the UI show "not published"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Zone means are acreage- or worked-area weighted, and the weight share is visible.
- [ ] A small high-quality zone does not outweigh a large low-quality zone in field quality.
- [ ] Zone crop value appears in the NAV breakdown and the total, or says unavailable.
- [ ] A changed zone moves field quality and NAV by the shown weighted amount in the same run.
- [ ] Empty zones are neutral and labelled, and unavailable zone values are never shown as zero.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] Zone quality, acres and weight share are bounded numbers with units, and the sort is a select with a visible current value.
- [ ] The deal (field-quality delta, NAV delta, cost) is visible before a zone action commits, and the result ends in a receipt with settled values.
- [ ] No zone id, cell index or raw field name appears on the zone card or NAV breakdown; ids live in a details disclosure.
- [ ] At 360 px the zone table has no horizontal overflow, controls are 44 px and axe is clean on the field card.
- [ ] A test names the behaviour: halving a zone's acres halves its weight share and its pull on field quality.

## Core dependencies (out of scope)

- Cell quality, zone weighting, zone crop value and NAV scoring are engine-owned; the UI displays them and never recomputes a mean or a value.
- The zone geometry that defines acreage is engine-owned.
- Missing values keep an honest unavailable state rather than a UI estimate.
