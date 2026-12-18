# Partial-coverage application farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree publishes a work-order Coverage receipt (worked versus planned acres, exact percentage, per-zone worked share, map-detail state and caps), a zone-strip overlay, a per-zone burn summary, and a "half versus whole" application receipt that states whether the worked cells received a whole-field pass's concentration (`src/_astro/src/components/game/coverage-receipt.tsx:39-130`, `src/_astro/src/components/game/grid-telemetry.tsx:529-679`, `src/_astro/src/components/game/field-desk.tsx:868-955`). Missing is the *drawing* half of the fantasy: no mask brush, no buffer hatch, no drift forecast-versus-actual, no pest-movement card and no rate multiplier; the receipt itself says those are not published by the projection (`src/_astro/src/components/game/coverage-receipt.tsx:328-334`). The strongest supported idea is honest local detail after the fact; the weakest is before-commit precision.

## What the prompt asks for

- Coverage masks, zone acreage and setback geometry readable before a half-field pass is requested.
- The painted mask carried through so the worked cells receive product and the mask is never silently discarded.
- A half-field pass at double rate raising N, P and K only in worked zones and burning locally.
- Buffers respected on a partial pass, with blocked acres visible.
- Damage kept local: over-spray burns only over-sprayed zones, and pest pressure moves to a named neighbour rather than vanishing.
- Wind and hail shifting which cells receive spray, shown as a forecast and then an actual.
- A map with Coverage, Buffer and Drift layers, plus zone cards and an application receipt.
- A product picker of what is on hand and a bounded rate stepper with a "same total" teaching sentence.
- Before-commit preview: worked acres, blocked acres, projected gain and burn, pest movement, drift and cost.
- An in-dialog receipt after Apply with "Do another" instead of a toast.
- Recovery for a buffer-violating mask, a missing mask, an unread zone and drift beyond forecast.
- A crew that walks the mask and leaves unfinished remainder visible; a season evidence card with pass/fail/unavailable rows.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Worked versus planned acres | yes | no | no | `src/_astro/src/components/game/coverage-receipt.tsx:236-253` renders `doneAcres`/`progressPct` against planned acres; mounted in `src/_astro/src/components/game/work-orders-desk.tsx:456`, itself on the Guided screen at `src/_astro/src/islands/GameScreen.tsx:1116` |
| Per-zone worked share | yes | no | no | `src/_astro/src/components/game/coverage-receipt.tsx:254-280` renders labelled progress bars from `zoneProgress`; type at `src/_elysia/app/src/protocol.ts:4652-4655` |
| Exact percent versus simplified map | yes | no | no | `src/_astro/src/components/game/coverage-receipt.tsx:91-130` distinguishes full/simplified/unavailable/unknown; `281-294` labels the percent "exact engine value" |
| Coverage caps | yes | no | no | `src/_astro/src/components/game/coverage-receipt.tsx:305-309` prints run/cell/column caps; source `src/_elysia/app/src/protocol.ts:4262-4267` |
| Mask-fallback notice | yes | no | no | `src/_astro/src/components/game/coverage-receipt.tsx:195-197`, `310-327`; plain copy at `src/_astro/src/game/language.ts:1039-1040` |
| Zone strips and acreage share | yes | partial | no | `src/_astro/src/components/game/field-desk.tsx:754-857` (acres, weight, rows, cells, strip range) and `868-955` (proportional overlay); opened from `src/_astro/src/components/game/office-dialog.tsx:267` |
| Half-versus-whole application parity | yes | no | no | `src/_astro/src/components/game/grid-telemetry.tsx:640-679` shows requested/applied/whole-field rate, worked share and a match/differs badge; source `src/_elysia/app/src/sessions/observation.ts:4843-4880` |
| Per-zone burn from a partial pass | yes | no | no | `src/_astro/src/components/game/grid-telemetry.tsx:529-639` with by-zone burned/floor/worst/nutrient columns; copy says a half-field pass can only burn worked strips (`631-635`) |
| Rate control with units | partial | partial | no | `src/_astro/src/game/action-fields.ts:565-585` bounds spray (`L/ac`) and fertiliser (`lb/ac`) rates; no multiplier or same-total sentence |
| Product picker from on-hand stock | no | no | no | `src/_astro/src/game/entity-choices.ts:39-110` offers fields, herds and housing only; no product or seed source in the dialog |
| Paint a coverage mask / buffer toggle | no | no | no | Farm map is field cards, not a cell grid (`src/_astro/src/components/game/farm-board.tsx:128-176`); no brush control anywhere |
| Buffer hatch and blocked acres | no | no | no | Not in the projection; `src/_astro/src/components/game/coverage-receipt.tsx:328-334` states hatch, drift and pest movement are not published; setback glossary at `src/_astro/src/game/glossary.ts:587-593` |
| Drift forecast versus actual | partial | partial | no | Only a same-day spray-stop code, risk and tolerance on the field microclimate board (`src/_astro/src/components/game/field-desk.tsx:1302-1316`); no forecast or per-cell actual |
| Pest movement to a named neighbour | no | no | no | No pest-delta field exists in `src/_elysia/app/src/protocol.ts:4120-4173`; no movement card in the frontend |
| Per-zone gain/burn/pest preview before Apply | no | no | no | The dialog preview is generic changed-sections plus a state digest (`src/_astro/src/components/game/action-dialog.tsx:506-555`); no zone-scoped projection |
| Deal block before Apply | partial | partial | no | Preview shows changes and a digest (`action-dialog.tsx:516-546`), but cost/cash-after are receipt money lines (`action-dialog.tsx:984-1012`), not a pre-Apply worked/blocked/burn block |
| In-dialog receipt with Do another | partial | partial | no | Receipt stage and "Do another" exist (`src/_astro/src/components/game/action-dialog.tsx:1061-1129`) but carry generic lines, not worked/blocked/burned/pest rows |
| Season evidence rows | partial | no | no | `src/_astro/src/game/season-recap.ts:743-792` has Zone strips and Burn threshold rows; no coverage/buffer/drift/pest rows; states are `reported`/`not reported`, not pass/fail/unavailable (`season-recap.ts:11-23`) |

## Gaps

- **No mask interaction.** There is no brush, no zone picker and no buffer toggle. The farm map is a card board with field selection only (`src/_astro/src/components/game/farm-board.tsx:128-176`), and the entity-choice source covers fields, herds and housing (`src/_astro/src/game/entity-choices.ts:39-110`). The prompt's first success — painting a mask and seeing the buffer refuse it — cannot occur.
- **The receipt is descriptive, not a coverage drawing.** `src/_astro/src/components/game/coverage-receipt.tsx:39-130` reads worked acres and percent, but the component explicitly says buffer hatch, drift forecast-versus-actual and pest-movement card are not published (`328-334`).
- **Blocked buffer acres are absent.** Setback is only a glossary definition (`src/_astro/src/game/glossary.ts:587-593`) and a generic work-order fallback sentence (`src/_astro/src/game/language.ts:1039-1040`); no count appears before or after a pass.
- **Drift is one same-day number.** The field microclimate board shows a work-window status with a drift code, risk and tolerance (`src/_astro/src/components/game/field-desk.tsx:1302-1316`); the weather strip says "Today only — the engine publishes no future-day verdict" (`src/_astro/src/components/game/weather-strip.tsx:163-169`). There is no forecast/actual pair.
- **Pest movement is not modelled in the UI.** No from/to zone or count exists in `src/_elysia/app/src/protocol.ts:4120-4173`, so a badge cannot be traced to a neighbour.
- **No rate multiplier teaching.** `src/_astro/src/game/action-fields.ts:565-585` gives a flat bounded rate with units; the "2x on 50% spends the same total" sentence and a multiplier stepper do not exist. The half-versus-whole parity badge in `grid-telemetry.tsx:661-673` is the closest current explanation, but it lives in a diagnostic drawer after the fact.
- **Money is not in the pre-Apply block.** Cost and cash-after appear in the shared receipt (`src/_astro/src/components/game/action-dialog.tsx:984-1012`) rather than beside the worked/blocked/burn estimates before commitment.
- **Density risk.** `src/_astro/src/components/game/coverage-receipt.tsx:305-309` packs three caps and a resolution caveat into one paragraph; the grid tables use vertical scroll boxes (`src/_astro/src/components/game/grid-telemetry.tsx:377-461`, `src/_astro/src/components/game/field-desk.tsx:754`), so 360 px behaviour relies on overflow containers rather than a reflow.

## Proposed UX

- **Farm map overlay:** add a Coverage layer toggle with three encodings — worked cells outlined, unworked cells neutral, buffer cells cross-hatched and labelled "buffer · protected strip near water". An arrow shows the downwind direction; the legend names the order and day. Reuse the existing overlay pattern from `field-desk.tsx:868-955` (band widths plus a text line) so the map and the table cannot disagree.
- **Application dialog:** after field and product, add a scope section — "Whole field" (default) or "Zones" with a checkable list showing acres and share. Reuse the schema-driven form (`src/_astro/src/components/forms/schema-form.tsx`) and the curated field metadata (`src/_astro/src/game/action-fields.ts:22-27`) so the rate stays bounded and unit-labelled. Add a rate multiplier stepper (1x/2x) with the sentence "2x on 50% spends the same total as 1x on 100%, but concentrates it".
- **Preview block:** per-zone rows of zone, acres, worked, blocked, projected nutrient delta, projected burn cells, pest direction and cost. Estimates carry a dotted underline and the word "estimate"; the worked fraction is the denominator, never whole-field acres.
- **Deal footer:** cost, cash after, worked acres, blocked acres, burn estimate and pest estimate in one block, with Apply disabled until at least one cell is worked and the reason shown beside it ("Paint at least one cell to apply").
- **Receipt stage:** reuse `action-dialog.tsx`'s receipt/`Do another` shell (`1061-1129`) to show worked acres, blocked acres, burned cells, pest movement and cost; keep it in place beside the preview, not as a toast.
- **Pest card:** "Pests moved Zone A → Zone B: +12" with both names and a link to the pest desk; never a vanishing badge. If the server has no source, show "Pest movement unavailable — not published".
- **Crew card:** show the mask preview and any buffer detour; if the crew finishes part of the mask, leave the remainder outlined on the map with a "remainder worked next pass" note rather than claiming full coverage.
- **Progressive disclosure:** new players see whole-field fertilize with a fence icon; the brush, buffer toggle and multiplier unlock after the first pass; drift forecast, pest card and evidence card come later.
- **Evidence card:** add coverage truth, local deposit, buffers, spray, pests and weather rows to the Spatial evidence section (`src/_astro/src/components/game/season-recap.tsx:186-194`), each with a real pass/fail/unavailable state rather than only `reported`/`not reported` (`src/_astro/src/game/season-recap.ts:11-23`).

## Data and server needs

- Publish blocked buffer acres and setback geometry per order. `WorkOrderView` currently carries `zoneProgress`, `committedZones`, `doneAcres`, `coverageRuns`, `coverageNote` and `coverageInvariants` only (`src/_elysia/app/src/protocol.ts:4652-4668`).
- Publish drift as a forecast and an actual per order (direction, cells, exposure). Today the field projection carries a spray-stop code, risk and tolerance (`src/_astro/src/components/game/field-desk.tsx:1104-1124`).
- Publish pest movement (from zone, to zone, count) or an explicit unavailable reason; no such field exists in the spatial projection (`src/_elysia/app/src/protocol.ts:4120-4173`).
- Publish a zone choice source (id, name, acres, share) so zone scope can be picked rather than typed; the current choice helpers have no zone function (`src/_astro/src/game/entity-choices.ts:39-110`).
- Expose the rate multiplier as a first-class argument, or derive it in the UI from rate and worked fraction and label it as a UI convenience; the tools take a flat per-acre rate (`src/_astro/src/game/action-fields.ts:565-585`).
- Carry a mask summary (worked fraction, cells, blocked cells) in the order projection so the receipt and the map agree by construction. The current `SpatialApplicationView` already has `workedFraction`, `appliedRate`, `wholeFieldRate` and `parity` (`src/_elysia/app/src/protocol.ts:4205-4220`) — extend that pattern rather than inventing a second truth.
- No personal data is involved; hashes and ids belong in a details disclosure with copy, never as bare map labels.

## Accessibility

- Worked, buffer and drift must use pattern plus label plus colour; a tint alone is not acceptable. The existing zone-strip overlay uses colour bands but pairs them with a text line and an `aria-label` (`src/_astro/src/components/game/field-desk.tsx:902-944`), which is the right precedent.
- Keyboard painting needs arrows to move, shift to extend, B to toggle buffer and plus/minus to change rate. No such handlers exist today; the existing focus class and reduced-motion block are available (`src/_astro/src/styles/global.css:183-194`, `216-235`).
- Units are acres, product units and ppm; the worked fraction is a percentage with underlying acres. Split the run-on cap sentence (`coverage-receipt.tsx:305-309`) into labelled values.
- Reduced motion freezes the drift arrow and turns spray particles into a static outline; sound stays opt-in per juice policy.
- At 360 px the mask tools, rate card and receipt must stack in one column. Current tables use `overflow-auto` rather than reflow (`grid-telemetry.tsx:377`, `field-desk.tsx:754`), so the new mask view needs its own stacked layout.
- Axe-clean with the dialog open; the brush's accessible name must include worked fraction and rate ("Brush, 10 of 20 acres, 2x"), matching the visible readout.
- "Buffer" needs a first-use explanation — "the protected strip near water" — linked from the dialog to the existing glossary entry (`src/_astro/src/game/glossary.ts:587-593`).

## Player mental model and learnability

- **Prerequisites:** the student knows a field is not uniform and that some strips near water are protected.
- **Likely misconception:** "Half at 2x equals whole at 1x." The rate card plus the existing half-versus-whole parity badge (`grid-telemetry.tsx:661-673`) correct it: the total spent is the same, but the worked half receives double and can burn.
- **First success:** painting a mask and seeing the buffer refuse the paint before any product is committed.
- **Teaching order:** paint a mask, meet the buffer, set the rate, read the preview, read the receipt, follow the pest movement.
- **Safe practice:** a practice field where the pass can be cancelled and the mask is not saved unless confirmed; the current practice/scored badge already exists in the session list (`src/_astro/src/components/common/session-list.tsx:52-56`).

## Usability risks

- **A whole-field average hides a local burn** - prevention: the receipt reports per-zone burn (`grid-telemetry.tsx:602-630`) and the map outlines worked cells; recovery: open the Burn view.
- **The player assumes the buffer was spread** - prevention: blocked acres appear before and after commitment; recovery: re-read the receipt and its blocked line.
- **Trust risk: the pest badge drops without a source** - prevention: the pest movement card names both zones and the count, or says unavailable; recovery: inspect both zone cards.
- **Drift is a surprise** - prevention: the forecast is dotted and labelled "estimate"; recovery: the receipt lists the actual cells beside the forecast.
- **The rate stepper accepts a value past the safe band** - prevention: clamp on blur with the allowed range and units shown, matching `action-fields.ts:22-27`; recovery: "Reset rate" restores the per-acre default.
- **A blocked buffer cell is invisible until commit** - prevention: blocked acres are counted beside Apply; recovery: the dialog clips the mask or offers a redraw, with plain copy from `language.ts:1039-1040`.

## Emotional experience and pacing

- **Before:** care for the land and the creek; the field is a place, not a spreadsheet.
- **During:** precision — small, deliberate choices about where product goes, with a calm dialog (juice level 1).
- **After:** satisfaction when only the weak rows changed; alertness when pests move to a neighbour.
- **Peak and ending:** the receipt reconciling worked, blocked and burned acres is the peak; the ending is a field healthier where it needed it. Remove the feeling that the map is decorative.

## Juice and feedback moments

- **Mask snaps** (level 1): cells click into the mask with a 2 px settle; reduced motion: instant; sound: a soft click, opt-in.
- **Buffer refuses** (level 1): the hatch flashes once with a "protected" label; reduced motion: label only; sound: none.
- **Receipt reconciles** (level 2): worked, blocked and burned tiles stack into a balanced line; reduced motion: static; sound: one settling note.
- **Pests move** (level 2): a small arrow runs between named zones; reduced motion: static badge; sound: a low warning, opt-in.

## Open questions

- Should drift be shown as a forecast before the pass, only as an actual afterwards, or both side by side as the prompt proposes?
- How much pest ecology can a student understand without a lesson, and at what point does a movement card become noise?
- Is a half-field preset the right first teaching, or should free painting come first?
- Does the engine publish enough buffer geometry to draw an honest hatch, or only a blocked-acre count?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Only worked cells gain product; buffer cells never gain product on a partial pass.
- [ ] The worked fraction, not whole-field acres, is the denominator shown in the receipt.
- [ ] Over-rate spray damage appears only in over-sprayed zones.
- [ ] Pest pressure moves to a named neighbour zone, or says unavailable, rather than disappearing.
- [ ] Weather drift is labelled an estimate before the pass and listed as actual cells after it.
- [ ] The evidence card has pass/fail/unavailable rows for coverage, deposits, buffers, spray, pests and weather.
- [ ] The product comes from a picker of what is on hand, and the rate is clamped to its band with the unit always visible.
- [ ] The deal (cost, cash after, worked and blocked acres, burn and pest estimates) is visible before Apply, and the dialog ends in a receipt.
- [ ] No mask id, zone id or product id appears on the map, rate card or receipt; ids live in a details disclosure with copy.
- [ ] At 360 px there is no horizontal overflow, every control is a 44 px target and axe is clean with the dialog open.
- [ ] A test names the behaviour: keyboard painting updates the worked fraction, and a mask that touches the creek buffer still applies product only to worked cells.

## Core dependencies (out of scope)

- Coverage rasterization, buffer masks, pest spread and drift are engine-owned; the UI displays their results and never invents a mask.
- Weather values and the hail swath are engine-owned; the UI never invents a forecast.
- Product stock, the tool contract for a rate multiplier and per-zone nutrient deltas need server/engine support; where absent the UI shows an honest unavailable state, not an estimate.
