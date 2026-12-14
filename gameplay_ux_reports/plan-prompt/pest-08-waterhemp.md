# Waterhemp - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-08-waterhemp.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - waterhemp has a real profile, scout pressure and resistance alerts, a resistance-history panel and a plant-back chip, but there is no weed map with patches, no seedbank chart, no browsable tool ladder, no treatment preview with a resistance delta, and no plant-back dialog in the planting path.

## What the prompt asks for

- Make weed pressure visible in the field and in the seedbank trend.
- Let the player choose a tool from a published ladder (herbicide, cultivation, mechanical) with honest cost and 85% efficacy.
- Make resistance a first-class, visible consequence of repeated same-mode choices.
- Warn about carryover and plant-back restrictions before committing to next season's crop.
- Make competition cost up to 30% of corn, early corn and soybean yield.
- Keep the 250 degree-day band advisory, never a guarantee and never money.
- Provide a weed map with patch intensity, a seedbank line with deposits and removals, a tool ladder table, a resistance panel, a plant-back dialog and a treatment preview.
- Teach rotation through the first tool choice and let mastery be a falling seedbank over three seasons.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Waterhemp profile with cost, efficacy, max loss | partial | partial | no | Profile is one object with $18/acre, 85%, 30% (`pests.ts:473-489`); the desk renders a name chip with threshold/loss in a tooltip (`pest-desk.tsx:548-565`) and cost/efficacy only inside the triage preview when fields exist (`pest-triage-wizard.tsx:139-156`) |
| Weed pressure in the field | partial | partial | no | Field view publishes a bounded `weedStage` and `weedPressure` band (`observe-views.ts:2936-2963`); the desk shows a threshold meter (`pest-desk.tsx:759-812`) |
| Weed map with patches | no | no | no | The farm map draws whole-field rectangles only, coloured by crop (`farm-board.tsx:153-235`); no in-field patch layer |
| Seedbank trend chart | no | no | no | Only alert text: a persisted stage alert and a one-season advisory projection (`observe-alerts.ts:2267-2310`); no deposits/removals line, no multi-year history |
| Tool ladder table | partial | partial | no | The scout returns cost-ordered `weedLadder` rows with cost, labour and chemical (`field-work.ts:995-1007`), but it lives in the tool payload and no component renders it; the only weed verbs are two mechanical passes (`action-catalog.ts:74-93`) |
| Resistance panel | partial | partial | no | `Resistance history` groups spray records by target/mode with a band and a meter (`pest-desk.tsx:717-729, 859-930`; `pest-plan.ts:337-413`); resistance alerts exist (`observe-alerts.ts:2312-2327`) but no per-tool resistance effect |
| Plant-back warning before planting | partial | partial | no | Pest desk shows `Plant-back <field> day N` only when a field record carries it (`pest-desk.tsx:980-984`; `pest-plan.ts:595-630`); the crop-season wizard has no plant-back step (`crop-season-wizard.tsx:26-41`) and the engine refuses later (`application-constraints.ts:612-616`) |
| Carryover visible | partial | partial | no | Carryover alert above 0.4 with a `get_crop_guide` pointer (`observe-alerts.ts:2328-2343`); no plan-time warning in the planting flow |
| Treatment preview (cost x acres, pressure drop, resistance delta) | no | no | no | The generic action dialog previews the engine result (`action-dialog.tsx:120-340`); nothing combines the ladder cost, expected pressure drop and resistance change |
| Yield loss reaches the lot | partial | partial | no | Seedbank penalty in pest quality (`agronomy.ts:1032`) and attribution lots/factors in the desk (`pest-desk.tsx:396-524`); no 30% cap line on the harvest card |
| Advisory band never money | yes | yes | no | GDD box is labelled `Advisory forecast - not a loss estimate` (`pest-desk.tsx:377-394`); the seedbank projection alert is marked `advisory-projection` (`observe-alerts.ts:2287-2310`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The seedbank is the heart of the fantasy but the UI hides its value: the field view deliberately publishes only a stage band and a fixed pressure (`observe-views.ts:2940-2943`), while the engine carries the raw fraction (`agronomy.ts:1453-1454`) and uses it in yield (`agronomy.ts:1032`).
- There is no multi-year seedbank trend and no deposits-versus-removals split; the only forward view is a single alert sentence (`observe-alerts.ts:2288-2310`).
- The tool ladder is invisible: `weedLadder` rows with cost, labour hours and chemical flag (`field-work.ts:995-1007`) are returned by `scout_field` but the outcome banner renders only a headline and explanation (`outcome-banner.tsx:197-238`), so the player never sees the table.
- Resistance is presented as spray-record history (`pest-desk.tsx:859-930`), not as a per-tool property; the ladder rows do not carry a resistance effect and the drawer does not say what a tool would do to resistance.
- The resistance meter is driven by distinct mode count, not by the engine's resistance factor (`pests.ts:1230-1290`), so the panel can read `low` while the engine's resistance is limiting control.
- Plant-back is a passive chip (`pest-desk.tsx:980-984`) with no allowed/blocked crop list, no wait period, and no gate in the planting wizard; the refusal arrives only when the engine rejects the plant order (`application-constraints.ts:612-616`).
- There is no weed map with patch intensity and no legend for light/moderate/heavy; the map is crop-coloured fields only (`farm-board.tsx:153-235`).
- No treatment preview: the player cannot see cost x acres, expected pressure drop or the resistance delta before applying (`action-dialog.tsx:120-340` is generic).
- The 250 degree-day band is shown only as a generic GDD advisory for whatever record is selected (`pest-desk.tsx:377-394`), not tied to waterhemp or to its growth stage.
- No waterhemp-specific suggestion: the only pest suggestion is the generic `Scout the field` from a pest alert (`suggestions.ts:154-174`).

## Proposed UX

- **Weed drawer** on the field card: `Waterhemp · pressure 62% · stage vegetative · seedbank falling (0.31 -> 0.28)`, with a small leaf glyph and a `Resistance: watch` chip.
- **Weed map**: the selected field expands into a grid of patches with hatch patterns for light / moderate / heavy plus a text legend; clicking a patch scopes the scout (`zoneId` already supported, `field-work.ts:712-720`).
- **Seedbank chart**: a multi-year line with two labelled series, `this season's deposits` and `removed by control`, plus a text summary `Seedbank fell 12% - fewer escapes next year`; the current season point is settled, future points are dashed and labelled `projection`.
- **Tool ladder table**: columns Tool, Mode, $/acre, Efficacy, Resistance effect, Plant-back, Note, sorted by cost with the current recommendation flagged; rows come from the scout payload rather than a hardcoded frontend list.
- **Resistance panel**: mode history with counts, the engine resistance band, and one plain sentence `The same mode is failing - rotate or cultivate`.
- **Plant-back dialog**: before a plant order, `This herbicide can restrict next season's crop`, with allowed crops, blocked crops and the wait period, and buttons `Choose another crop` / `Wait` / `Cancel`.
- **Treatment preview**: `Apply herbicide · 40 ac · $720 · expected pressure -18 pts · resistance +1 step · plant-back 14 d` with a compare row for `Cultivate` (different resistance profile) and `Wait`.
- **Primary flow:** scout patchy field -> read pressure and stage -> open ladder -> compare two tools -> confirm with the preview -> map patches fade -> seedbank/resistance deltas post -> next season's plant is checked against plant-back.

## Data and server needs

- Publish the persisted seedbank and a bounded multi-year trend per field instead of only a stage band (`observe-views.ts:2936-2963`); the engine already advances it (`agronomy.ts:1453-1454`).
- Project the tool ladder as a typed desk slice (`field-work.ts:995-1007` currently returns it inside a tool result) with mode, cost, efficacy, resistance effect and plant-back per tool.
- Surface the engine resistance factor per field alongside the spray-record history (`pests.ts:1230-1290`).
- Publish plant-back windows with allowed and blocked crops, not just a safe day (`pest-plan.ts:595-630` reads whatever the field record carries).
- Add a preview route or dry-run fields for the treatment: cost, expected pressure drop, resistance delta and carryover.
- Attribute waterhemp yield loss on the harvest lot view so the 30% ceiling can be shown as a settled number (`pest-desk.tsx:396-524` shows factors, not a cap).

## Accessibility

- Patch intensity must be pattern + text + value, never colour alone; the legend spells `light / moderate / heavy`.
- Units everywhere: `$/acre`, `%`, `acres`, `days`, and seedbank as an index with two decimals rather than a bare fraction.
- The seedbank chart needs a text summary and a table fallback, and must honour reduced motion for line transitions.
- The ladder is a real table with row and column headers; the plant-back dialog reads as two lists, `Allowed crops` and `Blocked crops`.
- Keyboard path: field card -> weed drawer -> ladder row -> preview -> confirm, with focus returned to the drawer on cancel.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a field, knows weeds compete with the crop, and has read one harvest grade.
- **Likely misconception:** one good herbicide solves weeds; the ladder beside the seedbank line shows that the same mode selects for resistance and leaves a multi-year bill.
- **First success:** scout a patchy field, pick one tool from the ladder and see pressure fall with the resistance and seedbank deltas reported.
- **Teaching order:** the weed map, the ladder, the resistance panel, the seedbank line, then plant-back when the first rotation decision arrives.
- **Safe practice:** browsing the ladder and previewing costs nothing; a refused application is specific and leaves the plan intact.

## Usability risks

- **Repeating one mode until it fails** - prevention: the resistance panel warns and the ladder flags the mode history; recovery: cultivation offers a different resistance profile.
- **Planting behind a carryover herbicide** - prevention: the plant-back dialog runs first with allowed crops and a wait period; recovery: `Choose another crop or wait` keeps the plan.
- **Judging control by this season only** - prevention: the seedbank line shows deposits and removals; recovery: the multi-year trend explains fewer escapes next year.
- **Treating the advisory band as a guarantee** - prevention: the band is tagged advisory and never money; recovery: the settled pressure is the only decision input.

## Emotional experience and pacing

- **Before:** annoyance at escapes above the canopy.
- **During:** strategic thinking - this year's cost against next year's resistance and seedbank.
- **After:** satisfaction when the seedbank falls, or a clear lesson when resistance rises.
- **Peak and ending:** the first season the seedbank visibly drops is the peak; the plant-back-aware rotation plan is the ending.

## Juice and feedback moments

- **Tool applied** (level 2): the weed map patches fade and the ledger line posts; reduced motion: static patch change; sound: sprayer or cultivator, opt-in.
- **Seedbank chart** (level 1): the line updates with deposits and removals labelled; reduced motion: static values; sound: none.
- **Resistance rise** (level 1): the panel sentence explains what is reduced; reduced motion: same; sound: none.
- **Plant-back refusal** (level 1): the dialog lists allowed and blocked crops clearly; reduced motion: same; sound: none.

## Open questions

- Do students plan across three seasons well enough for a seedbank chart to pay off?
- Is plant-back understood as a future constraint, or only as an error when it fires?
- Which tool should be the tutorial default so the first choice teaches rotation?

## Acceptance criteria

- [ ] A student can scout waterhemp, pick a tool and understand the cost without JSON.
- [ ] The ladder shows efficacy (85%), resistance effect and plant-back restriction.
- [ ] Resistance visibly rises with repeated same-mode use and reduces control.
- [ ] The seedbank trend responds to control choices and is visible as a trend.
- [ ] Plant-back is refused with a specific, recoverable message before commitment.
- [ ] Yield loss up to 30% reaches the harvested lot and sale.
- [ ] The advisory band is never money.
- [ ] The AI cockpit explains the tool choice and the resistance bet.

## Core dependencies (out of scope)

- Weed species charge economics, ladder contents and efficacy values.
- Seedbank and resistance models, carryover plant-back windows.
- Degree-day band (advisory-only today), threshold and settlement wiring.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - The seedbank is the heart of the fantasy but the UI hides its value: the field view deliberately publishes only a stage band and a fixed pressure (`observe-views.ts:2940-2943`), while the engine carries the raw fraction (`agronomy.ts:1453-1454`) and uses it in yield (`agronomy.ts:1032`). - still open
  - There is no multi-year seedbank trend and no deposits-versus-removals split; the only forward view is a single alert sentence (`observe-alerts.ts:2288-2310`). - still open
  - The tool ladder is invisible: `weedLadder` rows with cost, labour hours and chemical flag (`field-work.ts:995-1007`) are returned by `scout_field` but the outcome banner renders only a headline and explanation (`outcome-banner.tsx:197-238`), so the player never sees the table. - still open
  - Resistance is presented as spray-record history (`pest-desk.tsx:859-930`), not as a per-tool property; the ladder rows do not carry a resistance effect and the drawer does not say what a tool would do to resistance. - still open
  - The resistance meter is driven by distinct mode count, not by the engine's resistance factor (`pests.ts:1230-1290`), so the panel can read `low` while the engine's resistance is limiting control. - still open
  - Plant-back is a passive chip (`pest-desk.tsx:980-984`) with no allowed/blocked crop list, no wait period, and no gate in the planting wizard; the refusal arrives only when the engine rejects the plant order (`application-constraints.ts:612-616`). - still open
  - There is no weed map with patch intensity and no legend for light/moderate/heavy; the map is crop-coloured fields only (`farm-board.tsx:153-235`). - still open
  - No treatment preview: the player cannot see cost x acres, expected pressure drop or the resistance delta before applying (`action-dialog.tsx:120-340` is generic). - still open
  - The 250 degree-day band is shown only as a generic GDD advisory for whatever record is selected (`pest-desk.tsx:377-394`), not tied to waterhemp or to its growth stage. - still open
  - No waterhemp-specific suggestion: the only pest suggestion is the generic `Scout the field` from a pest alert (`suggestions.ts:154-174`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
