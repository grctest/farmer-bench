# Phosphate and potash fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - P and K are real priced inputs and the engine tracks the soil bank, sufficiency, crop removal and runoff, but the dashboard shows two unlabelled numbers in a shared gauge, never prices the runoff risk, and has no removal receipt to close the loop.

## What the prompt asks for

- Let the player buy and apply P and K as real, priced inputs with inventory.
- Show the soil bank and the crop's removal side by side, so build-up vs maintenance is a visible choice.
- Make runoff a real risk: near water or before heavy rain, applied P and K can leave the field and the money leaves with them.
- Tie soil sufficiency to yield and to the harvest report.
- Keep best and worst use observable, never hidden.
- Guided Farm: a `Soil bank` card in the field drawer with P and K bars, a `Spread P/K before planting` suggestion, a `Runoff watch` alert on fields near a watercourse and a harvest `Nutrient removal` line.
- Manual: More tools -> Nutrients -> `Apply fertilizer`, a product picker showing P2O5 / K2O content, and the field soil panel.
- AI cockpit: a nutrient timeline with product, rate, runoff risk, cost and the model's reason.
- Core loop: notice a low test -> read the bank, last removal and price -> choose build-up or maintenance -> read runoff risk from slope, buffer and forecast -> confirm -> watch the bank rise and read the removal receipt.
- Actions: buy P/K, apply, choose build-up rate, choose maintenance rate, view runoff risk, view removal receipt, open soil test.
- Screens: soil bank card with two bars, sufficiency bands and words, a runoff risk panel with a field-to-water diagram, an application wizard, an inventory card, history and an empty state.
- Feedback: cost, bank after, runoff band and expected loss, removal estimate before commitment; inventory and cash down once; warnings for rain within 48h, creek proximity and surplus banking.
- Progression: unlock with the first soil test, three tutorials, then variable rate, a two-year plan and a bank-keeper badge.
- Failure: no inventory, frozen field, application would wash into the creek, wrong product - each specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy and store P/K | partial | partial | no | `fertilizer-p2o5` $0.60/lb and `fertilizer-k2o` $0.55/lb (`fertilizer.json:18-40`); the shop shows name and category only, with no price, unit or stock (`shop-dialog.tsx:53-73`) |
| Soil bank with sufficiency bands | partial | partial | no | field status carries `phosphorusKgHa` and `potassiumKgHa` (`observability.ts:590-600`); the gauge shows P and K numbers (`crop-desk.tsx:339-385`) but no band word because the field publishes no target (`input-plan.ts:204-254`) |
| Sufficiency and limiting nutrient | no | partial | no | `get_nutrient_status` returns `adequate/deficient/excessive` rows and a limiting nutrient (`observability.ts:2578-2668`); no Guided surface |
| Product with P2O5 / K2O content | no | partial | no | product ids carry the oxide basis (`fertilizer.json:18-40`); the Manual product picker lists ids, and no gloss explains P2O5 or K2O anywhere (`glossary.ts` term list) |
| Build-up vs maintenance as a choice | no | partial | no | build-to-sufficiency rates exist (`soil-variable-rate.ts:131-151`); the price-ratio guidance is explicitly deferred (`nutrient-recommendations.ts:416-460`); no UI offers either rate |
| Runoff risk before spreading | no | partial | no | `get_erosion_status` returns `runoffPKgHa`/`runoffKKgHa`, slope, cover and waterway condition (`observability.ts:2520-2565`); the field projection computes the same values (`observe-views.ts:2990-3005`) but no card renders them and there is no `Runoff watch` alert |
| Buffer distance and near-water warning | no | no | no | spray labels expose `bufferM` (`input-plan.ts:551-601`); the handbook defines setback (`glossary.ts:408-414`); nothing pairs a field with a creek for P/K |
| Harvest removal receipt | no | no | no | crop removal settles at harvest (`crop-nutrients.ts:331-350`); the season recap has no nutrient line (`season-recap.ts:295-303`) |
| Reuse last removal for next season's rate | no | no | no | no surface stores or prefills a removal figure |
| AI nutrient timeline | no | no | no | the AI cockpit is a log stream (`AIScreen.tsx:160-213`); the trace groups `fertilise_` calls only on RunDetail (`decision-trace.ts:63`, `RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The bank card is not a bank: the Crop inputs gauge shows P and K as raw numbers with no sufficiency band, no `low/target/high` word and no last-season removal, and it is a farm-wide panel rather than the field the player is working (`crop-desk.tsx:339-385`).
- The guided form hides the decision. `fertilize` shows only the field target; product and rate are behind Expert JSON (`action-catalog.ts:96-104`, `action-dialog.tsx:200-210`), and the P2O5/K2O product distinction is never explained.
- Runoff is computed but invisible. The field projection produces `runoffPKgHa`/`runoffKKgHa` (`observe-views.ts:2990-3005`) and `get_erosion_status` returns them with slope and cover (`observability.ts:2520-2565`), but no component displays them and no alert watches a high-risk window.
- The expected loss is never priced: the engine can compute runoff kilograms but the UI has no dollars, no buffer gap and no `Apply anyway` framing for a high-risk spread.
- Build-up vs maintenance is untaught: the engine has rate curves (`soil-variable-rate.ts:131-151`) while the guidance itself is deferred (`nutrient-recommendations.ts:416-460`), and no surface contrasts the two intents or shows the cost per kg.
- No removal receipt exists, so the loop from spread to crop to next year's plan never closes; nothing offers `Use last removal`.
- The shop cannot show price, unit or stock (`shop-dialog.tsx:53-73`), and `Order` opens a form with no quantity field while the handler rejects a zero quantity (`input-market.ts:616-622`).
- No `Spread P/K` suggestion exists (`suggestions.ts`), and the tutorial has no soil-bank objective (`tutorial.ts:75-106`).
- The handbook has no `P2O5`, `K2O`, `build-up`, `maintenance` or `runoff` entry (`glossary.ts` term list), and `language.ts` has no nutrient refusal copy (`language.ts:3-30`).

## Proposed UX

- **Field drawer > Soil bank card:** two horizontal bars, `P 9 kg/ha · low` and `K 120 kg/ha · target`, each with the sufficiency band drawn behind the value, the word, and `Last removal: -18 kg P · -24 kg K`. One field at a time, opened from a bank chip on the field card.
- **Intent switch:** `Maintenance` (prefilled with last removal) vs `Build up` (targets the band) as two cards with `Cost per kg` and `Bank after` on each; the choice is explained in one sentence, and the second year's plan is a link, not a default.
- **Application wizard:** Field -> Product and rate -> Review. The product select shows `Phosphate (P2O5) · $0.60/lb` and `Potash (K2O) · $0.55/lb` with a first-use gloss (`P2O5 feeds phosphorus; K2O feeds potassium`); the rate input shows the bank before and after.
- **Runoff risk panel:** a small field-to-water diagram with the creek, the buffer distance, the slope, the next rain and a band. At high risk the `Apply` button stays available but the warning is unmissable: `Heavy rain within 48h - up to 30% may run off (~$84)` with `Choose a dry window`.
- **Harvest removal receipt:** on the lot report, `Nutrient removal: -18 kg P · -24 kg K` beside the bank line, with `Use last removal` for next season.
- **History:** applications by field and season with a bank sparkline and the removal that followed, so banking surplus is visible.
- **Empty state:** `No phosphate in the shed` with `Buy fertilizer`.
- **Manual:** keep the full form; add the same bank/runoff readout above it so the product and rate fields have context.
- **AI cockpit:** a `Nutrients` row per field in the run summary with product, rate, runoff band, cost and the model's reason, grouped from transcript entries.

## Data and server needs

- Project the P and K sufficiency band, limiting nutrient and removal history per field into `TurnContext`; `get_nutrient_status` already computes them (`observability.ts:2578-2668`).
- Surface `runoffPKgHa`/`runoffKKgHa`, slope, cover, waterway condition and the nearest watercourse distance in a typed field slice (`observe-views.ts:2990-3005`, `observability.ts:2520-2565`).
- Include product price, unit, oxide content and stock in the product projection (`observation.ts:1168-1177`, `fertilizer.json:18-40`).
- Add a `pk` preview slice to `fertilise_field` dry runs: bank after, removal estimate, runoff band and expected loss; `field_work` accepts `dry_run` (`input-schema-fallbacks.ts:333-345`).
- Carry a harvest removal summary into the report and season recap (`crop-nutrients.ts:331-350`, `season-recap.ts:295-303`).
- Add catalog actions `buy-pk` and `apply-pk` with visible product and rate inputs (`action-catalog.ts:96-104`).
- Keep the watercourse-buffer rule in one engine authority; the UI must show whichever is true, a hard block or a priced risk (`nutrient-recommendations.ts:416-460`).

## Accessibility

- P and K are written as `P2O5` and `K2O` with a plain-language gloss on first use, and the words `phosphorus`/`potassium` beside them.
- Rates follow the unit setting (`kg/ha` or `lb/ac`) and always show the unit.
- Risk bands carry words as well as colour; the field-to-water diagram has a text summary (`220 m from the creek, 4% slope, rain in 2 days`).
- The wizard is keyboard-complete and returns focus to the field card on close.
- Reduced motion keeps the bank bars instant and the diagram static.

## Player mental model and learnability

- **Prerequisites:** the student can read a soil test and knows a crop removes nutrients at harvest.
- **Likely misconception:** any P/K application is a gain. Near water or before heavy rain it can run off, so the runoff panel must price the expected loss next to the bank change.
- **First success:** apply the maintenance rate with last season's removal prefilled and watch the bank hold at target.
- **Teaching order:** read the bank card -> choose maintenance vs build-up -> read the runoff risk -> apply -> read the harvest removal receipt.
- **Safe practice:** a flat, dry field away from the creek for the first application.

## Usability risks

- **Spreading right before heavy rain** - prevention: the runoff band is unmissable and shows the expected loss when risk is high; recovery: the wizard offers a dry window or another field without discarding the rate.
- **Treating build-up as always better** - prevention: the bank card shows the cost per kg and the crop's one-season need; recovery: the history trend shows the banked surplus and lets the player drop back to maintenance.
- **Trust risk: losing the removal number for next year** - prevention: the harvest receipt offers `Use last removal`; recovery: it is stored in history by field and season.

## Emotional experience and pacing

- **Before:** a diagnosis - the ground is running down.
- **During:** an investment decision with a visible environmental stake.
- **After:** quiet confidence if the bank rose without runoff; a lesson if the creek took some.
- **Peak and ending:** the harvest removal receipt is the ending - it closes the loop from spread to crop to next year's plan. Remove the feeling that P/K is a number that only goes up.

## Juice and feedback moments

- **Bank bars rise after spreading** (level 2): the P and K bars step up with the sufficiency word; reduced motion: instant values; sound: none.
- **Runoff risk high** (level 1, decision surface): the field-to-water diagram shows the buffer gap and expected loss; reduced motion: same diagram with the text summary; sound: none.
- **Removal receipt at harvest** (level 2): the removed kilograms count out beside the bank; reduced motion: final values; sound: none.

## Open questions

- Should runoff risk be shown in kilograms, dollars or both?
- Is a five-year build-up plan too long for a student to feel, and should the bank card show a one-season goal instead?
- How close to the creek should `near water` be for the warning to bite without feeling arbitrary?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between build-up and maintenance after one application.
- [ ] Runoff risk and its expected cost are visible before spreading, especially near water.
- [ ] The harvest removal receipt can be reused as next season's rate.
- [ ] Soil P and K visibly rise and the crop responds in the season report.
- [ ] Cash and inventory move exactly once per action.
- [ ] Rejections are specific, non-destructive and leave a next step.

## Core dependencies (out of scope)

- The soil bank, uptake and removal maths, runoff thresholds, yield response and expiry rules are engine-owned (`crop-nutrients.ts:331-350`, `observability.ts:2520-2565`).
- Whether a watercourse buffer is a hard block or a priced risk is an engine rule; the UI must show whichever is true.
- Per-bushel removal ratios come from the catalog.
- A calibrated price-ratio rate table for P/K is not modelled yet (`nutrient-recommendations.ts:416-460`); until it is, the UI shows soil-test values and the build-to-sufficiency curve without promising a recommended rate.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The bank card is not a bank: the Crop inputs gauge shows P and K as raw numbers with no sufficiency band, no `low/target/high` word and no last-season removal, and it is a farm-wide panel rather than the field the player is working (`crop-desk.tsx:339-385`). - still open
  - The guided form hides the decision. `fertilize` shows only the field target; product and rate are behind Expert JSON (`action-catalog.ts:96-104`, `action-dialog.tsx:200-210`), and the P2O5/K2O product distinction is never explained. - still open
  - Runoff is computed but invisible. The field projection produces `runoffPKgHa`/`runoffKKgHa` (`observe-views.ts:2990-3005`) and `get_erosion_status` returns them with slope and cover (`observability.ts:2520-2565`), but no component displays them and no alert watches a high-risk window. - still open
  - The expected loss is never priced: the engine can compute runoff kilograms but the UI has no dollars, no buffer gap and no `Apply anyway` framing for a high-risk spread. - still open
  - Build-up vs maintenance is untaught: the engine has rate curves (`soil-variable-rate.ts:131-151`) while the guidance itself is deferred (`nutrient-recommendations.ts:416-460`), and no surface contrasts the two intents or shows the cost per kg. - still open
  - No removal receipt exists, so the loop from spread to crop to next year's plan never closes; nothing offers `Use last removal`. - still open
  - The shop cannot show price, unit or stock (`shop-dialog.tsx:53-73`), and `Order` opens a form with no quantity field while the handler rejects a zero quantity (`input-market.ts:616-622`). - still open
  - No `Spread P/K` suggestion exists (`suggestions.ts`), and the tutorial has no soil-bank objective (`tutorial.ts:75-106`). - still open
  - The handbook has no `P2O5`, `K2O`, `build-up`, `maintenance` or `runoff` entry (`glossary.ts` term list), and `language.ts` has no nutrient refusal copy (`language.ts:3-30`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
