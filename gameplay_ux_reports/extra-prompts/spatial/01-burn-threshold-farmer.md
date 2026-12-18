# Burn threshold - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/01-burn-threshold-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and unusually strong on the "witness" half of the prompt. Grid telemetry publishes the engine's bounded burn summary - cells, burned cells, floor cells, worst factor and a per-zone table - and states "unworked cells are never counted as burned. A half-field pass can only burn the strips it worked" (`src/_astro/src/components/game/grid-telemetry.tsx:554-639`). It also publishes an "Application receipt · half versus whole" comparing requested versus applied rate, worked share, whole-field rate at the same total product and a `match`/`differs` parity chip (`:640-679`), backed by `SpatialApplicationView` (`src/_elysia/app/src/protocol.ts:4198-4220`). What is missing is the *before* experience: there is no coverage brush, no burn-risk meter, no "2x on half" preset, no comparison drawer at commit time, and the Guided Farm farm map is a treemap with no burn layer. The season report has a "Burn threshold" evidence row (`src/_astro/src/game/season-recap.ts:774-787`).

## What the prompt asks for

- Per-cell nutrient and spray state when the season simulates cells, clearly labelled whole-field value otherwise.
- A half-field pass at double rate burns the worked half; unworked cells contribute nothing to severity.
- At the same total product, worked cells burn as severely as under a whole-field pass.
- A real burn is distinguishable from a preview, and a simulated cell from a fallback number.
- Burned cells reduce quality, yield or farm value in the same season, not in a footnote.
- A ruleset notice explaining why zones/cells are unavailable in Standard seasons.
- A season report row per guarantee: pass, fail or unavailable with evidence.
- A Farm map Burn layer, field-card nutrient/spray rows, a spray/fertilize dialog with coverage brush and burn-risk meter.
- An "Apply" receipt and a Spatial evidence card.
- A comparison drawer with "Half-field at 2x" and "Whole field at 1x" at equal total product.
- No raw field/product/mask ids, bounded unit-labelled numbers, and 360 px + axe-clean interactivity.
- A test that a 2x half-field mask produces worked-cell severity matching a whole-field pass at the same product.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bounded per-cell burn summary | yes | yes | no | `grid-telemetry.tsx:554-639`; `protocol.ts:4175-4196` |
| Burn counts honour worked cells only | yes | yes | no | "unworked cells are never counted as burned", `:631-635` |
| Half vs whole parity at same product | yes | yes | no | Application receipt, `:640-679`; `protocol.ts:4205-4220` |
| Per-zone burn table (cells/burned/floor/worst) | yes | yes | no | `:578-630` |
| Burn threshold table as engine rules | yes | yes | no | `:537-553`; `protocol.ts:4230-4234` |
| Nutrient quality includes burn factors | yes | yes | no | `field-desk.tsx:848-851`, `:987-989` |
| Season evidence row for burn threshold | partial | partial | no | `season-recap.ts:774-787` |
| Farm map Burn layer with hatch overlay | no | no | no | `play/farm-map.tsx` has no burn layer; burn is a table in `grid-telemetry.tsx` |
| Coverage brush with worked-fraction readout | no | no | no | No brush control; applications are generic forms |
| Burn-risk meter before commit | no | no | no | No risk meter in `action-dialog.tsx:506-560` |
| "2x on half" preset | no | no | no | No preset in the action catalog or forms |
| Comparison drawer before Apply | no | no | no | Comparison is post-hoc in grid telemetry only |
| In-dialog receipt with "Do another pass" | no | no | no | Generic receipt stage, `action-dialog.tsx:492-560` |
| Ruleset notice (Standard vs Realism) | no | no | no | Raw `rulesetId` shown in `farm-summary.tsx:273-277` |
| No raw ids on burn surfaces | no | no | no | Field/zone/product/order ids in monospace, `grid-telemetry.tsx:572`, `:606`, `:651-654` |

## Gaps

- **No Burn layer on the farm map.** The Guided Farm map is a static treemap (`play/farm-map.tsx` has no burn references); burn is a table inside Grid telemetry (`grid-telemetry.tsx:554-639`). The prompt's cell-by-cell scorch witness has no spatial rendering.
- **No pre-commit application tooling.** There is no coverage brush, worked-acres readout, "2x on half" preset, burn-risk meter or comparison drawer. Spray/fertilize go through the generic action dialog (`action-dialog.tsx:506-560`), whose preview does not mention burn at all.
- **The comparison is retrospective.** "Application receipt · half versus whole" (`grid-telemetry.tsx:640-679`) appears after the pass, not before it; the prompt's peak is the *side-by-side at commit time*.
- **The season evidence card is thin.** `season-recap.ts:774-787` reports a "Burn threshold" row with `reported`/`not reported`, a rule count and a note that the per-cell summary may not be published. It does not give pass/fail/unavailable per guarantee with linked evidence, and it does not report the parity guarantee from `SpatialApplicationView.parity`.
- **No ruleset teaching.** `farm-summary.tsx:273-277` prints the raw `rulesetId`; there is no "Zones and cells are simulated in Realism seasons; Standard seasons show whole-field values" notice with a link to season setup.
- **Raw ids on the burn surfaces.** Field ids, zone ids, product ids and order ids are shown in monospace throughout (`grid-telemetry.tsx:572`, `:606`, `:651-654`), instead of names with ids in a disclosure.
- **No quality/value delta tied to burn.** `nutrientQByZone` is shown alongside burn counts (`:602-625`) but there is no explicit "quality -2.1" line; the causal chain from burned cell to season value is left to the player.
- **No labelled estimate vs settled on burn.** The parity chip is a settled engine field (`protocol.ts:4217`); no projected burn appears in any preview, so there is no estimate to label.

## Proposed UX

- **Farm map Burn layer.** Add a map layer that shades only worked zone strips by severity, with a hatch pattern for burned cells, a neutral fill for unworked cells and a legend "light / heavy / unworked". Use `SpatialBurnSummaryView.byZone` (`protocol.ts:4195`) as the sole source; never infer severity from a field average. Reduced motion: static hatch; sound off by default.
- **Spray/fertilize dialog with a brush.** Add a coverage brush to the action dialog's details step: paint worked cells, see "12 of 24 acres", rate per acre and a "2x on half" preset that keeps total product equal. A burn-risk meter shows an *estimate* with a dotted underline and "estimate" label; the engine value is not available until settlement. The Apply footer repeats cost, cash after, worked acres and projected burn.
- **Comparison drawer at commit.** "Half-field at 2x" beside "Whole field at 1x" with equal total product; "Match total rate" recalculates both. The post-hoc receipt in grid telemetry (`grid-telemetry.tsx:640-679`) is the model for the columns and the `match`/`differs` chip - move that pattern forward into the dialog.
- **In-dialog receipt.** After Apply, the dialog stays open with burned cells, quality delta and cost, plus "Do another pass" and "Close". Keep the journal line as the long-term record; Grid telemetry remains the spatial evidence view.
- **Ruleset notice and evidence card.** Add a plain notice near the field card: "Zones and cells are simulated in Realism seasons. Standard seasons show whole-field values." Link to season setup. Extend the season report's burn row (`season-recap.ts:774-787`) into a small card with rows for threshold parity, partial coverage, live application and settlement, each pass/fail/unavailable with an evidence link.
- **Plain names.** Replace monospace ids with "Field 4 · spray · day 40"; keep ids in a details disclosure. Keep numbers bounded and unit-labelled ("rate per acre", "acres to one decimal", "burned cells as integers", "cost in dollars").
- **Mode variants.** Manual keeps the fertilize/spray work-order forms with a coverage-mask picker and field-status read; the AI cockpit lists the application call, the worked fraction it sent and the burn flags that came back. No new desk is required - the reuse set is the farm map, Grid telemetry, action dialog, journal and season report.

## Data and server needs

- `SpatialBurnSummaryView`, `SpatialApplicationView` and `burnThresholds` are already published (`protocol.ts:4175-4220`, `:4230-4234`, `:4268-4269`); the map and dialog should consume them without recomputing burn.
- Publish a bounded per-cell severity band (light/heavy/neutral) for worked cells only if the map is to shade cells; the current summary is per-zone, never per-cell. If no per-cell band is published, shade at zone-strip level and say so.
- Publish a projected burn estimate at application-preview time with an explicit `estimate` basis; today only settled burn exists.
- Publish the quality/value delta attributable to burn for the same season so the receipt can close the causal chain.
- Attach parity results to the season evidence card; `SpatialApplicationView.parity` (`protocol.ts:4217`) already carries `match`/`differs`.
- Redaction: field/product/mask/order ids belong in a details disclosure; keep raw cell kernels off the player wire.
- Privacy: no personal data is involved; the concern is benchmark integrity - presentation must never change the settled burn value or the parity verdict.

## Accessibility

- Burn severity uses colour, hatch pattern and a word ("light", "heavy", "unworked"), never colour alone; the brush is keyboard-operable with arrow keys, shift to extend and announced worked acres.
- Numbers carry units ("per acre", acres to one decimal, burned cells as integers, dollars); estimates have a dotted underline and an "estimate" label. Tabular figures keep the comparison columns aligned.
- Reduced motion turns ember pulses into a static hatch; sound is opt-in and never the only channel. "Burn" is explained on first use as "too much product in one spot" (already in the glossary, `game/glossary.ts:956-961`).
- The comparison drawer traps focus, Escape returns to the field card, and each control's accessible name matches its visible label ("Rate", "Worked acres") not an engine argument name.
- At 360 px the burn legend, comparison columns and receipt stack in one column with no horizontal overflow, brush/rate controls are 44 px targets, and axe reports no serious/critical violations with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows fertilizer helps up to a point, that more is not always better, and that a field has parts.
- **Likely misconception:** "Half the field at double rate is the same as the whole field." The correction exists *after* the fact in grid telemetry (`grid-telemetry.tsx:640-679`); it should be moved into the commit-time comparison drawer.
- **First success:** painting a half-field mask and watching only that half darken in the preview.
- **Teaching order:** see the whole-field warning, paint a mask, compare half against whole, read the receipt, open the evidence.
- **Safe practice:** a practice season with a small field; a pass can be cancelled before the day closes.

## Usability risks

- **The player reads an average and misses local burn** - prevention: the map shows burned cells and a count, not just a field average; recovery: open Grid telemetry and the receipt. The table already does this; the map does not.
- **The player assumes Standard shows cells** - prevention: the field card says "whole-field only" and links to ruleset help; recovery: switch to Realism or read the scalar value. Currently only a raw id is shown.
- **Trust risk - a green burn badge while cells are burned** - prevention: the badge derives from the worst cell and shows the count; recovery: the evidence card lists the disagreement. `worstFactor` is published (`protocol.ts:4182`) and already rendered (`grid-telemetry.tsx:576`).
- **The player compares passes with different total rates** - prevention: Compare offers "Match total rate"; recovery: reset the dialog.
- **Apply is disabled with no visible reason** - prevention: the reason sits beside the button ("paint at least one cell", "crew busy today"); recovery: the reason links to the control that fixes it.
- **A missing burn reading reads as zero burn** - prevention: "unavailable" with its reason; recovery: switch seasons or read the whole-field value. The current "Burn layer: unavailable" line (`grid-telemetry.tsx:554-560`) is honest.
- **Trust risk - the retrospective parity differs from the previewed estimate** - prevention: label the estimate as an estimate and keep the settled parity distinct; recovery: "Report a mismatch" keeps both.

## Emotional experience and pacing

- **Before:** caution - "I want to feed this field without hurting it." The ruleset notice and risk meter would supply this.
- **During:** focus, painting the mask and watching the risk meter; currently the generic form offers neither.
- **After:** relief when the burn matches expectation; healthy suspicion when it does not. The post-hoc receipt already supports this.
- **Peak and ending:** the side-by-side comparison is the peak; the ending is a receipt that confirms parity or becomes a filed finding. Remove the feeling that the numbers are decorative.
- Today the experience starts at "after": it has an excellent witness and no application ritual.

## Juice and feedback moments

- **Mask painted** (level 1): cells tint under the brush; reduced motion: instant tint; sound: a soft brush tick, opt-in.
- **Burn appears** (level 2): ember-orange cells pulse once with a count; reduced motion: static hatch and count; sound: dry crackle, opt-in.
- **Comparison settles** (level 2): both columns stamp "match" or "differs"; reduced motion: static stamp; sound: one comparison tone. The `match`/`differs` badge already exists in the retrospective view (`grid-telemetry.tsx:664-673`).
- **Evidence card passes** (level 3): a milestone seal when every row passes; reduced motion: static seal; sound: a quiet completion chime, opt-in.
- Decision surfaces stay at level 1; never animate the settled burn number away from its final value.

## Open questions

- Should a student see the burn threshold values, or only "at the limit"? The dashboard currently shows the full engine threshold table (`grid-telemetry.tsx:537-553`).
- Is the half-versus-whole comparison a teaching moment or too technical for a first season?
- How much burn history should the map keep before it becomes noise? No per-cell history is currently published.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The Burn layer shades worked cells only; unworked cells are never shown as burned.
- [ ] A half-field pass at 2x shows the same worked-cell severity as a whole-field pass at the same total product, or an honest unavailable state explains why not.
- [ ] Standard seasons show whole-field values with a visible reason, never a fake cell grid.
- [ ] Burned cells produce a downstream quality or value delta in the same season.
- [ ] Spatial evidence rows are pass, fail or unavailable, each linked to evidence.
- [ ] The comparison refuses unequal total rates or explains the difference.
- [ ] No raw tool name, JSON or id (field, product, mask, order) appears on the burn layer, dialog or receipt; ids live in a details disclosure.
- [ ] Every dialog number is bounded and unit-labelled, and the rate defaults to the last used value.
- [ ] The deal block is visible before Apply and the dialog ends in a receipt stage with "Do another pass".
- [ ] A test names the behaviour: a 2x half-field mask produces a burn receipt whose worked-cell severity matches a whole-field pass at the same total product.
- [ ] At 360 px the dialog and comparison drawer have no horizontal overflow and axe reports no serious/critical violations with the dialog open.

## Core dependencies (out of scope)

- Per-cell burn thresholds, coverage measurement and zone/cell gating are engine-owned (`src/farmbench/engine/spatial`); the UI displays them and never recomputes burn.
- The legacy whole-field scalar path remains the authority for Standard seasons.
- If the engine does not publish a per-cell severity band or a projected burn, the UI shows an honest unavailable state rather than an estimate.
- The settled parity verdict (`protocol.ts:4217`) is engine authority; a client-side comparison cannot certify "match".
