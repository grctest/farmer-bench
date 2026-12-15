# Waterhemp - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-08-waterhemp.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already carries waterhemp cost, efficacy, seedbank, resistance, carryover and plant-back, and the Weed screen exposes most of them as a table, but there is no tool ladder, no patch map, no plant-back dialog at planting time, and no player-facing receipt that joins this year's spend to next year's constraint.

## What the prompt asks for

- Weed pressure visible in the field and in a seedbank trend, not only as a number.
- A published tool ladder (herbicide, cultivation, mechanical) with honest cost and 85% efficacy.
- Resistance as a first-class, visible consequence of repeating one mode.
- Carryover / plant-back restrictions warned before committing next season's crop.
- Up to 30% competition loss on corn, early corn and soybean reaching the harvested lot.
- The 250 degree-day band kept advisory, never a guarantee and never money.
- A scout -> inspect -> choose -> confirm -> observe deltas -> harvest -> rotate loop.
- A bounded acres stepper defaulting to the whole field, with live $/acre x acres, resistance delta and plant-back preview.
- A settled receipt and a Review deal line, labelled ladder rows instead of product ids.
- Specific recoverable failures (wrong stage, no cash, plant-back blocked, resistant escapes, duplicate, forged values).
- Crew duties and guarded automation (no auto-application).
- Accessibility: pattern + text patches, units, chart text summaries, 360 px stacking, 44 px rows, axe-clean with the drawer open.
- An AI cockpit with pressure/seedbank chart, tool decision trace, resistance trajectory and yield-loss attribution.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weed pressure and stage visible | partial | partial | partial | Weed screen table has stage band, pressure, passes per field (`src/_astro/src/components/game/pest-desk.tsx:1165-1296`); crop risk strip has a weed band (`src/_astro/src/game/crop-plan.ts:289-305`) |
| Seedbank trend | partial | partial | no | One row cell shows persisted now -> one-season projection (`pest-desk.tsx:1255-1267`); projection is advisory and excluded from settlement (`:1285-1290`; `src/farmbench/engine/observe-alerts.ts:2474-2555`); no multi-year chart |
| Tool ladder with cost / efficacy / mode | partial | yes | partial | Scout returns the cost-ordered ladder with $/acre and labour (`src/farmbench/tools/registry/field-work.ts:788`, `:990-1000`); no ladder table in the dashboard |
| Resistance visible and consequential | partial | partial | partial | Persisted same-mode factor table and mode history (`pest-desk.tsx:1749-1942`); spray gate refuses extreme resistance (`field-work.ts:374`); resistance alert at >= 0.5 (`observe-alerts.ts:2529-2545`) |
| Plant-back before next crop | partial | partial | no | Review tab shows a plant-back sentence (`pest-desk.tsx:1630-1636`; `src/_astro/src/game/pest-plan.ts:1464-1489`); label catalog lists plant-back days (`pest-desk.tsx:1980-1982`); `plant_field` refuses after the wait (`field-work.ts:295`) but no pre-plant dialog offers an allowed crop |
| 30% competition loss reaches the lot | yes | yes | partial | Profile `maxYieldLossPct: 0.3` (`src/farmbench/engine/pests.ts:464-477`); settlement is engine-side; Pest desk harvest attribution names causes, not a final number (`pest-desk.tsx:463-591`) |
| Degree-day band advisory | partial | partial | no | Degree-day block says "Advisory forecast - not a loss estimate" (`pest-desk.tsx:444-461`); no waterhemp-specific 250 DD explainer |
| Acres bounded, default field, live preview | partial | partial | no | The spray form is the generic action dialog with schema fields (`src/_astro/src/components/game/action-dialog.tsx:340-520`); no weed-specific stepper or resistance/plant-back preview |
| Receipt with settled deltas | partial | partial | partial | Action dialog has preview -> receipt with dry-run hash (`action-dialog.tsx:428-520`); no "cultivated 40 acres - $720 - pressure 70 -> 18 - seedbank -8%" line |
| Patch map with legend | no | no | no | `farm-board.tsx` is a field-level treemap; no weed patch layer |
| Specific failures in plain language | partial | partial | partial | Tool refusals carry codes and reasons (`field-work.ts:295`, `:374`); the desk surfaces disabled reasons on buttons (`pest-desk.tsx:1145-1147`) |
| Crew duties / guarded automation | partial | partial | no | Pest-related tasks exist in the workforce surface; no "block planting when plant-back is not met" guard card |

Legend: yes = the current surface carries the full requirement; partial = a related surface exists but a named piece is missing; no = nothing in the current dashboard carries it.

## Gaps

- `weedScreens` builds a table row, not a weed map: there is no per-field patch intensity or light/moderate/heavy legend anywhere (`src/_astro/src/game/pest-plan.ts:1526-1610`).
- The seedbank display is a single table cell with a one-season advisory projection; there is no multi-year line chart with "this season's deposits" and "removed by control" (`pest-desk.tsx:1255-1267`).
- The tool ladder exists only in the `scout_field` result payload (`field-work.ts:990-1000`); the dashboard has no ladder rows with mode, efficacy, resistance effect and plant-back beside each tool.
- The plant-back check happens inside `plant_field` as a refusal (`field-work.ts:295`) or as a sentence in the pest drawer (`pest-desk.tsx:1630-1636`), never as a pre-plant dialog that lists allowed crops first and blocked crops with their wait.
- The Review deal line is generic: `describeChoice` plus the dry-run state hash (`action-dialog.tsx:450-520`), not "Herbicide A - 40 acres - $720 - resistance +1, soybean plant-back 10 months".
- Waterhemp is a blocking species that banks heavily (`src/farmbench/engine/application-constraints.ts:1732-1740`), but no copy tells the player that escapes set seed faster than cosmetic weeds.
- The AI cockpit has a pest domain group (`src/_astro/src/game/decision-trace.ts:61-64`) but no pressure/seedbank chart, resistance trajectory or yield-loss attribution.

## Proposed UX

- Add a "Waterhemp" section at the top of the Weed screen: a small field grid per selected field with three patch tones (hatched light, cross-hatched moderate, solid heavy), a legend with words, and a chip "Waterhemp escapes spotted" when stage is medium or large.
- Put a two-line seedbank sparkline beside the grid: persisted seedbank over seasons and a dashed advisory projection, with the caption "projection - excluded from settlement". A missing first season reads "no seedbank history yet", never zero.
- Below it, the tool ladder as cards on mobile and a table on desktop: Tool, Mode, $/acre, Efficacy 85%, Resistance effect, Plant-back, Notes. Each row is a labelled button; no product id appears.
- The apply flow is a drawer with three steps: Acres (stepper 1..field acres, default whole field), Review (cost x acres, expected pressure drop, resistance delta, plant-back months for the next crop), Apply. The Review footer repeats "This is a spend and a future constraint, not just this year's cost".
- Plant-back dialog: when the plan includes a next crop, show allowed crops first, then blocked crops with "wait N months" and a "Choose an allowed crop" action that writes the choice back to the plan.
- Receipt: "Cultivated 40 acres - $720 - pressure 70 -> 18, seedbank -8%, resistance unchanged. Soybean plant-back: 10 months." with "Apply another tool" and "Done".
- Resistance rise gets a one-line causal sentence in the panel: "You have used mode X three times; the same tool now controls far less."
- AI trace: add a Waterhemp card that names the chosen tool, why, the resistance bet, and the seedbank delta, with errors linked to their code in words.

## Data and server needs

- The scout result already carries `weedLadder`, `resistance`, `weedSeedbank` and `sprayLabelPolicy` (`field-work.ts:788`, `:990-1000`); the frontend needs this projected into the desk rather than only the action result.
- Multi-year seedbank history needs a persisted series (currently only the alert's one-season projection exists, `observe-alerts.ts:2501-2520`).
- Patch intensity needs a per-field or per-zone weed layer in the field observation; `weedStage` and `weedPressure` are field-level today (`pest-plan.ts:1539-1544`).
- Plant-back needs structured `allowedCrops` / `blockedCrops: { crop, monthsRemaining }` rather than a single elapsed/required day pair (`pest-plan.ts:1452-1489`).

## Accessibility

- Patch intensity uses hatch pattern + word + tone, so grayscale still separates light, moderate and heavy.
- Every figure carries its unit: `$18/acre`, `85%`, `30%`, `250 degree-days`, `acres`, `months`.
- The seedbank chart has a text summary ("seedbank 1.20 now, 1.06 projected next season") and a reduced-motion static variant.
- The ladder row is a 44 px target; the apply footer keeps its buttons at 44 px; at 360 px the table becomes one card per tool with each column as a labelled line.
- The plant-back dialog reads as two labelled lists, not colour-coded chips; axe-clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a field and knows weeds compete with the crop.
- **Likely misconception:** one good herbicide solves weeds. The ladder shows efficacy, resistance effect and plant-back on every row, and the seedbank line shows the multi-year bill.
- **First success:** scout a patchy field, pick one ladder row, and see pressure fall with the seedbank and resistance deltas reported.
- **Teaching order:** the weed map, the ladder, resistance, the seedbank, then plant-back.
- **Safe practice:** a refused application changes nothing, and the ladder can be browsed before committing.

## Usability risks

- **Repeating one mode until it fails** - prevention: resistance panel warning plus mode history on each ladder row; recovery: cultivation offers a different resistance profile.
- **Planting behind a carryover herbicide** - prevention: the plant-back dialog runs before the plan is committed; recovery: "Choose an allowed crop or wait" keeps the plan.
- **Judging control by this season only** - prevention: the seedbank line separates deposits from removals; recovery: the multi-year trend explains fewer escapes.
- **Reading the degree-day band as a guarantee** - prevention: the band is tagged advisory; recovery: settled pressure is the decision input.
- **A tool disabled without a visible reason** - prevention: the row says "Blocked: soybean plant-back 4 months"; recovery: an allowed crop or cultivation is offered in the row.
- **A missing seedbank read as an empty bank** - prevention: "no seedbank history yet"; recovery: the chart explains the first data point instead of drawing zero.

## Emotional experience and pacing

- **Before:** annoyance at escapes above the canopy.
- **During:** strategic calculation - this year's spend against next year's resistance and seedbank.
- **After:** satisfaction when the seedbank falls, or a clear lesson when resistance rises.
- **Peak and ending:** the first season the seedbank visibly drops is the peak; a plant-back-aware rotation plan is the ending.

## Juice and feedback moments

- **Tool applied** (level 2): the patch tones lighten and the ledger line posts; reduced motion: static patch change; sound: sprayer or cultivator, opt-in.
- **Seedbank line** (level 1): the projected segment updates with deposits and removals labelled; reduced motion: static values; sound: none.
- **Resistance rise** (level 1): the panel sentence explains what is reduced; reduced motion: same; sound: none.
- **Plant-back refusal** (level 1): the dialog lists allowed and blocked crops; reduced motion: same; sound: none.

## Open questions

- Do students plan across three seasons well enough for a seedbank chart to pay off?
- Is plant-back understood as a future constraint or only as an error at planting?
- Which tool should be the tutorial default so the first choice teaches rotation?

## Acceptance criteria

- [ ] A student can scout waterhemp, pick a tool and understand the cost without JSON.
- [ ] The ladder shows 85% efficacy, resistance effect and plant-back restriction.
- [ ] Resistance visibly rises with repeated same-mode use and reduces control.
- [ ] The seedbank trend responds to control choices and is labelled advisory.
- [ ] Plant-back is refused with a specific, recoverable message listing allowed crops.
- [ ] Up to 30% yield loss reaches the harvested lot and the sale.
- [ ] The advisory band is never shown as money.
- [ ] The AI cockpit explains the tool choice and the resistance bet.
- [ ] No tool id, mode code or JSON appears on the ladder or receipt.
- [ ] Acres is bounded and defaults to the field; $/acre, %, months and days carry units.
- [ ] Review shows cost, resistance delta and plant-back together before Apply; the receipt settles the same lines.
- [ ] A missing seedbank history reads "no history yet", not zero; a blocked tool names its plant-back reason in text.
- [ ] At 360 px there is no overflow and axe is clean with the drawer open; a test names the plant-back refusal.

## Core dependencies (out of scope)

- Weed species charge economics, ladder contents and efficacy values.
- Seedbank and resistance models, and carryover plant-back windows.
- Degree-day band (advisory-only today), threshold and settlement wiring.
- Per-zone weed patch data and a multi-year seedbank series.
