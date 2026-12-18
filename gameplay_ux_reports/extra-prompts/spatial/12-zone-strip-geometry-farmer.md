# Zone-strip-geometry farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/12-zone-strip-geometry-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Zone board and Grid telemetry board are unusually strong on this exact subject: they publish zone acres, share, rows, cells and strip row ranges; draw a proportional strip overlay with a headland tail; state "strips + headland = field" and "no cell counted twice" when the engine's `stripsReconcile` is true; explain zero-row zones as neutral; and say rows follow acreage with largest-remainder rounding (`src/_astro/src/components/game/field-desk.tsx:754-955`, `src/_astro/src/components/game/grid-telemetry.tsx:844-960`). Missing is the *setup* half: there is no field-layout form to edit zone acres, no before/after preview, no clamping of totals and no Save receipt. The player can read a 70/30 field accurately; they cannot draw it.

## What the prompt asks for

- Each zone's acres, grid dimensions and strip row range visible before acting.
- 70/30 acres producing row counts that track the shares, not an even split.
- The final zone taking the leftover rows so no cell is dropped or duplicated.
- Headland excluded from every strip and shown in the totals, never double-counted.
- A squeezed zone contributing zero cells and staying neutral in rollups.
- Correct strip row/column addressing covered by the layer hash.
- Night close and zone means consuming the strips.
- A season evidence card with pass, fail or unavailable for proportions, headland, zero rows and settlement.
- A strip overlay with headland hatch, a zone table sortable by share and a "zone too small for a cell" notice.
- A layout preview in setup with before/after strips and "strips + headland = field cells".
- Bounded acre inputs with units, remaining acreage shown and total clamped to the field.
- Keyboard zone cycling, reduced-motion strip appearance and 360 px stacking.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone acres, share, rows, cells | yes | yes | no | `src/_astro/src/components/game/field-desk.tsx:800-853`; type `src/_elysia/app/src/protocol.ts:4045-4061` |
| Strip row range in text | yes | partial | no | `field-desk.tsx:539-550`, `824-826` ("0–17" ranges); source `protocol.ts:4053-4058` |
| Proportional strip overlay | yes | no | no | `field-desk.tsx:868-955` draws bands whose widths are row shares; caption at `950-953` says rows follow acreage with largest-remainder rounding |
| Headland shown and excluded | yes | partial | no | `field-desk.tsx:890-944` (headland tail and totals); engine computes `headlandRows` at `src/_elysia/app/src/sessions/observation.ts:5143-5148` |
| Reconcile / no cell counted twice | yes | no | no | `field-desk.tsx:936-943` uses `stripsReconcile`; engine sets it at `observation.ts:5149-5150`; recap at `src/_astro/src/game/season-recap.ts:743-759` |
| Zero-row zone neutral and labelled | yes | partial | no | `field-desk.tsx:811-819`, `858-867`; grid drawer at `src/_astro/src/components/game/grid-telemetry.tsx:944-950` |
| Grid dimensions | yes | yes | no | `grid-telemetry.tsx:463-485` (`widthCells × heightCells`, chunk cells, requested vs allocated cell size) |
| Zone sort control | no | no | no | The table has no sort select (`field-desk.tsx:754-857`) |
| Field-layout acre editor | no | no | no | No layout form exists; zone data is read from `context.fields` (`field-desk.tsx:592-639`) |
| Before/after layout preview | no | no | no | No preview control; `field-desk.tsx:868-955` shows only the current strips |
| Clamp / remaining acreage | no | no | no | No acre input exists in the frontend; `src/_astro/src/game/action-fields.ts:22-27` bounds other numeric fields but not zone acres |
| Save receipt with balanced totals | no | no | no | Generic receipt shell exists (`src/_astro/src/components/game/action-dialog.tsx:1061-1129`) but no zone-layout content |
| Layer hash covers strip ranges | no | no | no | Field checksum is published (`grid-telemetry.tsx:447-451`) but its coverage text (`observation.ts:5179`) does not mention strips |
| Evidence rows | partial | no | no | `season-recap.ts:743-759` has one Zone strips row with pass/fail, but no proportions/headland/zero-row/settlement rows |

## Gaps

- **No layout editor.** Zone acres arrive from `context.fields` (`field-desk.tsx:592-639`); nothing lets the player edit them, see remaining acreage or clamp a total to the field.
- **No before/after preview.** The overlay at `field-desk.tsx:868-955` shows only the current allocation, so the prompt's "70/30 acres will get 17 and 7 rows; 2 rows are headland" cannot be shown as a decision.
- **No sort.** The table's weight column is static (`field-desk.tsx:754-857`); a sort select with a visible current value is absent.
- **No Save receipt.** There is no "A 17 rows, B 7 rows, headland 2 rows, no cell twice" balanced-total receipt; the generic dialog receipts carry call details (`action-dialog.tsx:984-1012`).
- **Strip ranges use row starts only.** `stripRangeText` (`field-desk.tsx:539-550`) renders rows but not the column ranges present in the engine type (`protocol.ts:4053-4058`), so "Rows 1-17, columns 1-12" is not shown.
- **Headland acreage is not labelled.** The overlay uses `headlandRows` (`field-desk.tsx:890-929`) but no acreage figure, while the prompt asks for a legend entry with acreage.
- **Overlap / mismatch checks have no UI.** `stripsReconcile === false` prints "totals disagree — report this" (`field-desk.tsx:940-943`), but there is no overlap highlight or filing action.
- **Evidence coverage is narrow.** `season-recap.ts:743-759` has one Zone strips row; there are no proportions, headland, zero-row or settlement rows, and states are `reported`/`not reported` (`11-23`).

## Proposed UX

- **Field setup layout form:** a bounded acre input per zone with units, remaining acreage shown and the total clamped to field acres, following the numeric-field metadata pattern (`src/_astro/src/game/action-fields.ts:22-27`). No new desk — reuse the existing action-dialog shell.
- **Before/after preview:** two small strip diagrams with "strips + headland = field cells" beneath, and a line "70/30 acres → 17 and 7 rows; 2 rows headland". Show the zero-row chip beside Save with its consequence.
- **Save receipt:** keep the balanced total in place — "A 17 rows, B 7 rows, headland 2 rows, no cell twice" — with "Adjust" and "Start season", reusing `action-dialog.tsx:1061-1129`.
- **Zone table upgrade:** add a sort select with a visible current value, and render both row and column ranges in text ("Rows 1–17, columns 1–12") from the published strip geometry.
- **Strip overlay upgrade:** keep the proportional bands (`field-desk.tsx:902-930`), add a headland legend entry with acreage, and use pattern plus label plus colour so the hatch never depends on colour alone.
- **Zero-row handling:** keep the existing neutral chip and explanation (`field-desk.tsx:858-867`) beside Save, with "Raise detail or enlarge the zone" as the next action.
- **Mismatch / overlap:** highlight the disagreeing field and offer "File finding"; never silently rebalance.
- **Evidence card:** add proportional rows, remainder, headland, zero-row neutrality, addressing and settlement rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).
- **Setup reconciliation line:** the preview always ends with three numbers and a verdict — "strips 24 rows + headland 2 rows = field 26 rows · 312 cells, no cell twice". If the engine reports a mismatch, the line becomes "totals disagree — report this", the Save button disables with that reason beside it, and the player is offered "Adjust" rather than a forced retry.
- **Zero-row consequence:** the chip reads "Zone D is too small for a cell at this detail; it contributes nothing" and sits beside Save, not in a footnote. The "Raise detail or enlarge the zone" action is a link to the detail rung (which does not exist yet — see Core dependencies) and is labelled unavailable with a reason when it cannot be reached from setup.
- **Overlay legend:** one entry per zone with its name, acres, share and row range, plus a headland entry with its acreage and the word "not farmed". Bands use a pattern and a printed row count so the overlay survives grayscale and reduced motion; the table remains the full accessible equivalent.
- **Overlap recovery:** when a cell would belong to two zones, the preview highlights the pair of rows and names the overlapping range; Save is blocked until the acre inputs are adjusted, and the player's edited values are preserved rather than reset.
- **AI cockpit:** job view shows strip row ranges and covered-cell counts, read-only and level 0.

## Data and server needs

- Publish column ranges per strip, not only `startRow`/`rows` (`src/_elysia/app/src/protocol.ts:4053-4058`).
- Publish headland acreage and the expected row split in the setup preview, so the UI can show a before/after without recomputing geometry.
- Publish an acre-edit operation with clamping and remaining-acreage feedback; today zone data is read-only from `context.fields` (`field-desk.tsx:592-639`).
- Publish an overlap/mismatch finding operation, or state that the check is engine-side and the UI only reports `stripsReconcile`.
- Publish whether the layer checksum covers strip ranges; current coverage text mentions layers, channels, tick weights, accumulators and closed cells (`observation.ts:5179`).
- No personal data is involved; zone ids stay in a details disclosure, not on the overlay.

## Accessibility

- Zone strips use pattern, label and colour together; the current overlay uses colour bands plus an `aria-label` and a text line (`field-desk.tsx:902-944`), which is the right base.
- Row and column ranges are written in text, and the zone table remains the accessible alternative to the overlay.
- The headland hatch has a legend entry with acreage; keyboard cycles zones and reads each range.
- Reduced motion: strips appear instantly rather than sliding, consistent with `src/_astro/src/styles/global.css:216-235`.
- At 360 px the layout preview stacks before/after and the zone table becomes rows with no horizontal overflow; current table wraps in `overflow-auto` (`field-desk.tsx:754`), so the new form needs reflow.
- Axe-clean on field setup; each strip's accessible name reads "Zone A, 17 rows, 68 acres", matching the visible band label, and acre inputs/Save are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a zone is part of a field measured in acres and that cells are small squares.
- **Likely misconceptions:** "Every zone gets the same number of rows" and "headland is a zone." The proportional overlay and the "strips + headland = field" line correct both.
- **First success:** seeing 70/30 acres become visibly uneven strips with the totals reconciling.
- **Teaching order:** acres, rows, headland, zero-row handling.
- **Safe practice:** the layout preview happens in setup and is not committed until the season starts.

## Usability risks

- **Headland is double-counted** - prevention: totals line "strips + headland = field" and a blocked layout on mismatch (`field-desk.tsx:936-943`); recovery: adjust the acre inputs.
- **A tiny zone silently disappears** - prevention: zero-row chip beside Save (`field-desk.tsx:858-867`); recovery: adjust the zone or detail.
- **Trust risk: strips look even while acres differ** - prevention: rows and share columns side by side with proportional bands (`field-desk.tsx:800-919`); recovery: the evidence card.
- **Strips overlap** - prevention: overlap check in the preview; recovery: highlight the overlap and block Save.
- **An acre field accepts a negative or over-field value** - prevention: clamp on blur with remaining acreage shown; recovery: "Reset to even split" restores valid totals.
- **A layout is saved while a zone still has zero rows** - prevention: zero-row chip sits beside Save with its consequence; recovery: raise detail or enlarge the zone.

## Emotional experience and pacing

- **Before:** designing a field, with the pleasure of laying out a patchwork.
- **During:** reading the strips and reconciling totals; keep setup calm (level 1).
- **After:** confidence that the map matches the acres.
- **Peak and ending:** the totals reconciling is the peak; the ending is a layout that fits. Remove doubt about hidden cells.

## Juice and feedback moments

- **Strips settle** (level 1): bands snap to rows; reduced motion: instant; sound: none.
- **Headland hatch** (level 1): the hatch draws once; reduced motion: static; sound: none.
- **Zero-row zone** (level 2): a small neutral chip with a reason; reduced motion: static; sound: one soft note, opt-in.
- **Layout confirmed** (level 2): the totals stamp balanced; reduced motion: static; sound: a warm tick, opt-in. Earned once per layout.

## Open questions

- Should headland be visible by default or on demand?
- What minimum zone size should get at least one cell, and who decides?
- Is a zero-row zone acceptable, or should setup warn earlier?
- Can the engine publish column ranges and headland acreage, or must the UI say unavailable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Strip rows follow acreage shares and the last zone takes the remainder.
- [ ] Headland rows are excluded from every strip and shown in the totals.
- [ ] A zero-row zone is neutral in rollups and visibly labelled.
- [ ] No cell belongs to two zones, and the total equals the field.
- [ ] Strip ranges and covered cells are readable before the end of the phase.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] Zone acres are bounded number inputs with units and a visible remaining total, and the sort is a select with a current value.
- [ ] The preview's deal (rows per zone, headland, zero-row zones, totals) is visible before Save, and Save ends in a balanced-total receipt.
- [ ] No zone id or cell index appears on the strip overlay; the table carries names, acres and ranges in text.
- [ ] At 360 px there is no horizontal overflow, acre inputs and Save are 44 px and axe is clean on setup.
- [ ] A test names the behaviour: a 70/30 field yields proportional row counts whose cells plus headland equal the field count.

## Core dependencies (out of scope)

- Zone geometry, strip building, cell addressing and headland rules are engine-owned; the UI displays the published allocation.
- Acreage definitions and the largest-remainder rule are engine-owned; the UI never recomputes a strip.
- When a zone has no cells, the UI shows a neutral state rather than a guess.
