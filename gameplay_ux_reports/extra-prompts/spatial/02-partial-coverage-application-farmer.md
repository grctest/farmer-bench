# Partial-coverage application farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the work-order Coverage receipt shows worked versus planned acres, per-zone progress, coverage caps and mask-fallback honesty (`coverage-receipt.tsx:181-326`), but nothing lets the player paint, preview or inspect a mask, and buffer, drift and pest-movement views are explicitly not published.

## What the prompt asks for

- Coverage masks, zone acreage and setback geometry readable before a half-field pass is requested.
- The painted mask carried through: the worked cells receive product and the mask is never silently discarded.
- Local feeding: a half-field pass at double rate raises N, P and K only in worked zones and burns locally.
- Buffers respected even on a partial pass, with blocked acres visible.
- Local damage: over-spray burns only the over-sprayed zone, and pest pressure moves to a named neighbour rather than disappearing.
- Weather that matters: wind and hail shift which cells receive spray, shown as a forecast and then an actual.
- A season report with pass, fail or unavailable for coverage, deposits, buffers, spray, weather and pests.
- Map layers for coverage mask, buffer hatch and drift arrows; zone cards; an application receipt; a Partial-coverage evidence card.
- A rate multiplier showing total product and local rate together, with the plain sentence "2x on 50% spends the same total as 1x on 100%, but concentrates it".
- Before commitment: worked acres, blocked acres, projected local nutrient and burn, expected pest movement and cost.
- After commitment: a journal line such as "Fed 10 of 20 acres at 2x. Buffer blocked 1.2 acres. 4 cells burned. Pests moved to Zone B: +12."
- Warnings for wind drift and for a mask that includes buffer cells; never hide blocked or unworked cells.
- Deal before commitment and an in-dialog receipt with "Do another", not a toast.
- Progression from whole-field fertilize with a fence icon, to the brush, buffer toggle and rate multiplier, to the drift forecast, pest card and evidence card.
- Recovery for a buffer-violating mask, a missing mask, a missing zone reading and drift beyond forecast.
- A crew that walks the mask, auto-repeat that never expands it, and a remainder left visible when the crew cannot finish.
- Accessibility: pattern plus label plus colour, keyboard painting, acres and ppm units, reduced motion, and a first-use definition of "buffer".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Worked versus planned acres | yes | no | no | `coverage-receipt.tsx:37-78` reads `doneAcres`, `acres` and `progressPct`; rendered at `224-242`; mounted only in the Guided work-orders desk (`work-orders-desk.tsx:458`) |
| Per-zone worked share | partial | no | no | `coverage-receipt.tsx:243-269` renders `zoneProgress` progress bars; type `protocol.ts:4133-4135`; a standard order without zone slices says so at `244-246` |
| Exact percentage versus simplified map | yes | no | no | `coverage-receipt.tsx:270-283` labels progress "exact engine value"; `89-116` explains full/simplified/unavailable/unknown map states |
| Coverage caps | yes | no | no | `coverage-receipt.tsx:294-298` prints run cap, cell cap and max columns from `spatial.coverageCaps` (`protocol.ts:3787-3791`, `observation.ts:4302-4306`) |
| Mask-fallback warning | yes | no | no | `coverage-receipt.tsx:299-316` renders `WORK_ORDER_MASK_FALLBACK` notices; the engine emits them at `scheduler/index.ts:1162` |
| Engine invariant verdict | yes | no | no | `coverage-receipt.tsx:210-223` shows a withheld-map banner when `coverageInvariants === 'fail'` (`protocol.ts:4147-4149`) |
| Coverage mask painting or preview | no | no | no | No mask control exists; spray/fertilize forms expose rate only (`action-fields.ts:544-562`) and zone scope is free text (`field-work.ts:240-281`) with no zone picker (`entity-choices.ts:38-178`) |
| Buffer hatch and blocked acres | no | no | no | The receipt never carries blocked acres; `coverage-receipt.tsx:317-323` states a buffer hatch is not published by the work-order projection |
| Drift forecast versus actual | partial | no | no | Only a spray-stop drift code, risk and tolerance are shown (`field-desk.tsx:1300-1316`); no forecast, no per-cell actual, and `coverage-receipt.tsx:319-321` says the drift card is not published |
| Pest movement to a named neighbour | no | no | no | No pest-movement card or neighbour field exists; the pest desk reports pressure only |
| Rate multiplier with same-total readout | no | no | no | The rate field is a plain bounded number (`action-fields.ts:544-562`); no multiplier or "same total" sentence exists |
| Per-zone nutrient, burn and pest projection | no | no | no | The preview stage is generic (`action-dialog.tsx:467-505`); zone nutrient quality is post-close only (`field-desk.tsx:847-851`) |
| Deal block before Apply | partial | partial | no | The Preview step shows changed sections and a state digest (`action-dialog.tsx:467-505`); cost and cash-after are only in the receipt money lines (`action-dialog.tsx:924-933`) |
| In-dialog receipt | partial | partial | no | `action-dialog.tsx:86`, `883-980` keeps a receipt stage with "Do another", but it lists money lines and a seal, not worked/blocked/burned acres or pest movement |
| Strip allocation overlay | yes | no | no | `field-desk.tsx:867-954` draws bands and a reconcile line from `field.strips`; `grid-telemetry.tsx:843-959` repeats the table |
| Evidence card for coverage | partial | no | no | `season-recap.ts:589-756` has Zone strips and Burn threshold rows; no coverage, buffer, drift or pest rows |
| Work-window and spray-stop context | yes | partial | no | `weather-strip.tsx:143-159` shows today's spray/harvest/outdoor verdicts; `field-desk.tsx:1300-1316` shows spray stop and drift; `language.ts:153-157` explains setback and drift refusals |

Legend: yes = the surface carries the requirement today; partial = some published value or a generic surface exists but the requirement's core interaction is missing; no = no player-facing affordance.

## Gaps

- There is no mask, no brush and no buffer toggle in any mode; the zone scope argument exists but is a free-text id (`field-work.ts:240-281`) with no zone source in the dialog (`entity-choices.ts:38-178`).
- The receipt is descriptive after the fact: worked acres, zone progress and caps, but no blocked acres, no burn per zone, no pest delta and no drift actual (`coverage-receipt.tsx:224-292`).
- Buffer protection is invisible: the only trace is the generic water-setback error (`language.ts:153`) and a glossary entry (`glossary.ts:659-664`); no hatch, distance label or blocked-acre count exists.
- Drift is a single risk number on the field environment card (`field-desk.tsx:1300-1316`); it is neither a forecast before the pass nor an actual after it.
- Pest movement is not modelled in the UI at all; there is no "moved to Zone B" card and no neighbour count.
- The rate control has no multiplier, no same-total readout, and no "spends the same total but concentrates it" teaching line.
- The deal block is not before Apply: cost and cash after appear only after the pass in the receipt (`action-dialog.tsx:924-933`).
- The percentage-versus-map distinction is honest but dense: `coverage-receipt.tsx:89-116` is a paragraph of states with no hierarchy, and the cap line (`294-298`) mixes units in one sentence.
- The empty state (`coverage-receipt.tsx:188-199`) says no zoned pass is running, which a player can read as "nothing to see" rather than "there is nothing yet - apply a pass".

## Proposed UX

- **Field map overlay:** a Coverage toggle with three bands - worked (solid outline), buffer (cross-hatch plus "buffer 5 m"), drift (a single arrow with a direction word). Unworked cells stay neutral. A legend line names the source ("from order WO-12, day 143").
- **Application dialog:** after field and product, a scope section: "Whole field" (default) or "Zones" with a checkable zone list showing acres and share; a rate multiplier stepper (1x/2x) with the sentence "2x on 50% spends the same total as 1x on 100%, but concentrates it"; a live worked-acres and blocked-acres readout.
- **Preview block:** per-zone rows - zone, acres, worked, blocked, projected nutrient delta, projected burn cells, pest direction. Estimates carry a dotted underline and the word "estimate".
- **Deal footer:** cost, cash after, worked acres, blocked acres, burn estimate, pest estimate - all in one block, with Apply disabled until the mask has at least one cell and the reason beside it.
- **Receipt stage:** worked acres, blocked acres, burned cells, pest movement and cost, with "Do another" and "Close"; the existing receipt shell can carry it (`action-dialog.tsx:883-980`).
- **Pest card:** "Pests moved Zone A → Zone B: +12" with both zone names and a link to the pest desk; never a vanishing badge.
- **Progressive disclosure:** new players see whole-field fertilize with a fence icon; the brush, buffer toggle and multiplier unlock after the first pass; the drift forecast and evidence card come later.
- **Evidence card:** coverage truth, local deposit, buffers, spray, pests and weather rows, each pass/fail/unavailable with a one-line evidence detail.

## Data and server needs

- Publish blocked buffer acres and buffer geometry per order; today `WorkOrderView` carries only `zoneProgress`, `coverageRuns`, `coverageNote` and `coverageInvariants` (`protocol.ts:4133-4149`).
- Publish drift as forecast and actual per order (direction, cells, exposure), not just a spray-stop code on the field.
- Publish pest movement (from zone, to zone, count) or an explicit unavailable reason; the current observation has no such field.
- Expose per-zone nutrient deltas and burn projections in the dry-run preview, or add a dedicated preview payload the dialog can read.
- Add a zone choice source for the dialog (zone id, acres, share) so `zoneId`/`zones` can be picked rather than typed (`field-work.ts:240-281`).
- Surface the rate multiplier as a first-class argument or derive it in the UI from rate and worked fraction; the current tool takes a flat per-acre rate.
- Carry a mask summary (worked fraction, cells, blocked cells) in the order projection so the receipt and the map agree by construction.

## Accessibility

- Mask and buffer must use pattern plus label plus colour; a tint alone is not acceptable (`coverage-receipt.tsx:249-267` already uses a plain progress bar, which is a good fallback).
- Keyboard painting: arrows move, shift extends, B toggles the buffer overlay, plus/minus changes the rate; no such interaction exists today.
- Units: acres, product units and ppm; the worked fraction is a percentage with acres available. The cap line should be split into labelled values, not one run-on sentence (`coverage-receipt.tsx:294-298`).
- Reduced motion freezes the drift arrow and turns spray particles into a static outline.
- At 360 px the mask tools, rate card and receipt stack in one column without horizontal overflow; the current receipt uses flex-wrap rows (`coverage-receipt.tsx:230-241`) but the tables in `grid-telemetry.tsx` scroll horizontally (`376-460`).
- Axe: the progress bars have accessible names (`coverage-receipt.tsx:258`, `275`); the new brush needs an accessible name that includes worked fraction and rate ("Brush, 10 of 20 acres, 2x").
- "Buffer" needs a first-use explanation ("the protected strip near water") - the glossary exists (`glossary.ts:659-664`) but is not linked from the dialog.

## Player mental model and learnability

- **Prerequisites:** the student knows a field is not uniform and that some areas are protected.
- **Likely misconception:** "Half at 2x equals whole at 1x." The rate card corrects it: the total is the same, but the worked half gets double and can burn.
- **First success:** painting a mask and seeing the buffer refuse the paint.
- **Teaching order:** paint a mask, meet the buffer, set the rate, read the receipt, follow the pest movement.
- **Safe practice:** a practice field; the pass can be cancelled before commit and the mask is not saved unless confirmed.

## Usability risks

- **A whole-field average hides a local burn** - prevention: the receipt reports per zone and the map shows burned cells; recovery: open the Burn view.
- **The player assumes the buffer was spread** - prevention: blocked acres appear before and after; recovery: re-read the receipt.
- **Trust risk: the pest badge drops without a source** - prevention: the pest movement card names both zones and the count; recovery: inspect the zones.
- **Drift is a surprise** - prevention: the drift forecast is labelled as an estimate; recovery: the receipt lists the actual cells.
- **The rate stepper accepts a value past the safe band** - prevention: clamp on blur and show the allowed range with units; recovery: "Reset rate" restores the default.
- **A blocked buffer cell is invisible until commit** - prevention: blocked acres are counted beside Apply; recovery: the dialog clips the mask or offers a redraw.

## Emotional experience and pacing

- **Before:** care for the land and the creek.
- **During:** precision - small, deliberate decisions about where the product goes.
- **After:** satisfaction when only the weak rows changed; alertness when pests move.
- **Peak and ending:** the receipt reconciling worked, blocked and burned is the peak; the ending is a field healthier where it needed it. Remove the feeling that the map is decorative.

## Juice and feedback moments

- **Mask snaps** (level 1): cells click into the mask; reduced motion: instant; sound: a soft click.
- **Buffer refuses** (level 1): the hatch flashes once with a "protected" label; reduced motion: label only; sound: none.
- **Receipt reconciles** (level 2): worked, blocked and burned tiles stack into a balanced line; reduced motion: static; sound: one settling note.
- **Pests move** (level 2): a small arrow runs between zones; reduced motion: static badge; sound: a low warning, opt-in.

## Open questions

- Should drift be shown as a forecast before the pass or only as an actual afterwards?
- How much pest ecology can a student understand without a lesson?
- Is a half-field preset the right first teaching, or should free painting come first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Only worked cells gain product; buffer cells never gain product on a partial pass.
- [ ] The worked fraction, not the whole field, is the denominator shown in the receipt.
- [ ] Over-rate spray damage appears only in over-sprayed zones.
- [ ] Pest pressure moves to a named neighbour zone rather than disappearing.
- [ ] Weather drift is labelled an estimate before the pass and listed as actual cells after it.
- [ ] The evidence card has pass, fail or unavailable rows for coverage, deposits, buffers, spray and pests, and weather.
- [ ] The product comes from a picker of what is on hand, and the rate is clamped to its band with the unit ("per acre") always visible.
- [ ] The deal (cost, cash after, worked and blocked acres, burn and pest estimates) is visible before Apply, and the dialog ends in a receipt.
- [ ] No mask id, zone id or product id appears on the map, the rate card or the receipt; ids live in a details disclosure.
- [ ] At 360 px there is no horizontal overflow, every control is a 44 px target, and axe is clean with the dialog open.
- [ ] A test names the behaviour: keyboard painting updates the worked fraction, and a mask that touches the creek buffer still applies product only to worked cells.

## Core dependencies (out of scope)

- Coverage rasterization, buffer masks, pest spread and drift are engine-owned; the UI displays their results (`farmbench/engine/spatial/coverage.ts`).
- Weather values and the hail swath are engine-owned; the UI never invents a forecast.
- Any value the engine does not publish keeps an honest unavailable state instead of an estimate.
