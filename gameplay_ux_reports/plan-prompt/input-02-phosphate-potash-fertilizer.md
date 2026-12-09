# Phosphate and potash fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - P and K can be ordered and applied through the shared fertiliser form and soil tests can be read from the inbox, but there is no soil-bank card, runoff-risk panel, removal receipt or build-up vs maintenance choice.

## What the prompt asks for

- Buy and apply P and K as real, priced inputs with inventory.
- Show the soil bank and the crop's removal side by side, so build-up vs maintenance is a visible choice.
- Make runoff a real risk: near water or before heavy rain, applied P and K can leave the field and the money leaves with them.
- Tie soil sufficiency to yield and to the harvest report.
- Keep best and worst use observable, never hidden.
- Guided Farm: `Soil bank` card in the field drawer with P and K bars, `Spread P/K before planting` suggestion, `Runoff watch` alert near a watercourse, harvest `Nutrient removal` line.
- Manual: `More tools` -> `Nutrients` -> `Apply fertilizer`, a product picker showing P2O5/K2O content, and a field soil panel.
- AI cockpit: a nutrient timeline with product, rate, runoff risk, cost and the model's reason.
- Application wizard with build-up or maintenance rate, inventory card, history, empty state.
- Before/after feedback, warnings for rain and buffer distance, tutorials, crew handling, accessibility.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy P/K with product and quantity | partial | partial | partial | `order_input` (`inputs.ts`) via the generic `shop-dialog.tsx` list, which shows no P2O5/K2O content, unit or price |
| Apply P/K | partial | partial | partial | `fertilise_field` (`field-work.ts`) is the same work order as N; the Guided dialog labels it `Fertilize a field` |
| Soil bank (P and K) with sufficiency band | partial | partial | partial | `soil_test` and `get_field_status` are read tools; `FieldObservation` carries `phosphorusKgHa`, `potassiumKgHa` and `nutrientUptakeKgHa`, but `view-model.ts` drops them |
| Build-up vs maintenance choice | no | no | no | No UI computes or prefills either rate; the raw rate field is the only control |
| Runoff risk near water and before rain | no | no | no | `FieldObservation` carries `runoffPKgHa`, and `set_field_setbacks` exists for buffers, but no risk panel exists; warnings only appear as engine text after the fact |
| Harvest removal receipt | no | no | no | No season report in Guided Farm; `RunDetail.tsx` shows the final score only |
| Inventory card | partial | partial | no | `holdings-card.tsx` aggregates product rows with quantity/value/lots, no average price or expiry |
| History by field and season | partial | partial | partial | `journal-panel.tsx` local journal plus inbox, filterable only by crops/animals/money |
| AI nutrient timeline | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript has tool names and codes |

## Gaps

- `src/_astro/src/game/view-model.ts` drops P, K, runoff and uptake from the field tiles even though `TurnContext.fields` carries them.
- `src/_astro/src/components/game/action-dialog.tsx` has one rate input and no notion of build-up vs maintenance, no bank-after preview and no runoff band.
- `src/_astro/src/components/game/shop-dialog.tsx` cannot distinguish a P product from a K product beyond its category string; there is no composition or price.
- `src/_astro/src/game/suggestions.ts` never suggests a P/K pass, a maintenance rate or a dry window; `tutorial.ts` has no soil-bank objective.
- The `Runoff watch` alert the prompt describes has no home: the Alerts tab renders engine alerts as text, with no field link or expected-loss number.
- The harvest removal receipt is absent, and inventory lacks average cost and expiry.
- The AI cockpit has no structured nutrient decisions.

## Proposed UX

- **Soil bank card (field drawer, Soil tab):** two horizontal bars for P and K with current value, sufficiency band and a word (`low`, `target`, `high`), plus `Last removal: -18 kg P, -24 kg K` and a `Spread P/K before planting` suggestion when low.
- **Rate choice:** two cards - `Maintain` (prefills last season's removal) and `Build up` (targets the band, shows years to target and cost per kg). The review shows the bank before and after.
- **Runoff risk panel:** a small field-to-water diagram with buffer distance, slope and the next rain, a risk band with a word, and the expected loss in kg and dollars. When risk is high the `Apply` button stays available but the warning is unmissable.
- **Application wizard:** Field -> Product and rate -> Review. The review shows cost, bank after, runoff band and the crop removal estimate.
- **Warnings before commitment:** `Heavy rain within 48h - up to 30% may run off`, `This field is within 10 m of the creek - buffer recommended` (with a link to `set_field_setbacks`), `Rate above the crop's one-season need - the surplus stays banked`.
- **Harvest removal receipt:** a card after harvest with P/K removed and a `Use last removal` button that prefills next season's maintenance rate.
- **Inventory card:** P2O5 and K2O on hand, average price, expiry and a `Buy` shortcut.
- **Records:** P/K application history by field and season with the bank trend.
- **AI cockpit:** a nutrient timeline with product, rate, runoff risk read, cost and the model's reason.

## Data and server needs

- Add P, K, runoff, uptake and buffer distance to a typed field projection in `TurnContext` (`protocol.ts`), sourced from `FieldObservation`.
- Product metadata: P2O5/K2O content, unit, price and pack size in `TurnContext.products` (currently id/name/category from `observation.ts`).
- Extend `PreviewResult.details` for `fertilise_field`: cost, bank after, runoff band, expected loss and removal estimate.
- Inventory projection: average cost and expiry, or lot rows.
- Harvest removal data from the run report or a new projection.
- A field-to-water geometry source for the runoff diagram; if the engine already computes slope and buffer, expose them in the field observation.
- `suggestions.ts` and `tutorial.ts` rules for soil-bank and runoff objectives.

## Accessibility

- `P2O5` and `K2O` appear with a plain-language gloss on first use (`phosphate - roots and energy`).
- Rates follow the unit setting (`kg/ha` or `lb/ac`) and always show the unit.
- Risk bands carry words as well as colour; the field-to-water diagram has a text summary (`creek 22 m west, slope 4%`).
- The wizard is keyboard-complete and returns focus to the field card on close.
- Reduced motion keeps the bank bars instant.
- Application history is a real table with headers.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain build-up vs maintenance after one application.
- [ ] Runoff risk and its expected cost are visible before spreading, especially near water.
- [ ] The harvest removal receipt can be reused as next season's rate.
- [ ] Soil P and K visibly rise and the crop response appears in the season report.
- [ ] Cash and inventory move exactly once per action, and rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The soil bank, uptake and removal maths, runoff thresholds, yield response and expiry rules are engine-owned.
- Whether a watercourse buffer is a hard block or a priced risk is an engine rule; the UI must show whichever is true.
- Per-bushel removal ratios come from the catalog.
- Harvest-to-removal attribution depends on engine result data.
