# Phosphate and potash fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - soil P and K are read per field (gauges with a target band, sufficiency words and a limiting-nutrient badge), products can be bought and applied through the shared fertilize action, and the engine already computes P/K runoff per field; but the runoff number is never shown, there is no build-up versus maintenance choice, no removal receipt that feeds next season's rate, and the engine itself defers a calibrated P/K rate table.

## What the prompt asks for

- Buy and apply P and K as real, priced inputs with inventory.
- Show the soil bank and the crop's removal side by side, so build-up versus maintenance is a visible choice.
- Make runoff a real risk: near water or before heavy rain, applied P and K can leave the field and the money leaves with them.
- Tie soil sufficiency to yield and to the harvest report.
- Keep best and worst use observable, never hidden.
- Guided Farm: a `Soil bank` card in the field drawer with P and K bars, a `Spread P/K before planting` suggestion, a `Runoff watch` alert on fields near a watercourse and a harvest `Nutrient removal` line.
- Manual: `More tools` -> `Nutrients` -> `Apply fertilizer`, a product picker showing P2O5 / K2O content, and the field soil panel.
- AI cockpit: a nutrient timeline with product, rate, runoff risk, cost and the model's reason.
- A bounded rate stepper (`kg/ha` or `lb/ac`, default at maintenance or the chosen build-up target, clamped on blur), a product picker naming oxide content and price, and a field picker showing P and K bands rather than an id.
- A soil bank card with two horizontal bars, current value, band and word, plus last removal; a runoff risk panel with a field-to-water diagram, buffer distance, slope, next rain, risk band and expected loss.
- An application wizard (Field -> Product and rate -> Review), inventory card, history and an empty state.
- Before/after feedback, warnings, an in-dialog receipt and the full deal (bank before/after, removal estimate, runoff band and expected loss, cost, cash after) before commitment.
- Tutorials, later layers (variable rate, a two-year plan, a `Bank keeper` badge), specific failures, crew/automation, and the AI's product/rate/window choice with the runoff it read.
- Accessibility: oxide gloss on first use, unit-following rates, worded risk bands with a text summary of the diagram, keyboard-complete wizard with focus return, instant bank bars under reduced motion, 360 px stacking and clean axe.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy P/K | yes | yes | no | Shop Inputs tab includes `fertilizer` (`shop-dialog.tsx:81-100`); `order-input` shows unit price, stock, cost and cash after (`action-summary.ts:75-195`) |
| Apply P/K | yes | yes | partial | `Fertilize a field` takes `product_id` and `rate_lb_ac` (`action-catalog.ts:221-229`); the catalog unit is on the N, P2O5 or K2O basis (`field-work.ts:592-593`) |
| Soil bank with P and K | partial | partial | no | Per-field N/P/K gauges with a target band and status (`input-plan.ts:204-254`; `crop-desk.tsx:803-849`); no bank-versus-removal pairing |
| Sufficiency words and limiting nutrient | yes | yes | no | Nutrient check rows with `P ... · status` and a `limiting` badge (`crop-desk.tsx:859-935`; `input-plan.ts:426-523`) |
| Removal side by side | no | no | no | No P/K removal view; the season recap carries only nutrition uptake and amendment factors (`season-recap.ts:423-511`) |
| Build-up vs maintenance | no | no | no | No UI choice; the engine has no calibrated P/K rate table and says so (`nutrient-timing.ts:203-218`), and `get_nutrient_status` returns soil values without a P/K rate (`observability.ts:2568-2653`) |
| Runoff risk shown | no | no | no | `runoffPKgHa` / `runoffKKgHa` are computed per field (`observe-views.ts:3609-3629`; `observe.ts:1177-1178`) but no frontend reads them; the only runoff copy is the glossary entry (`glossary.ts:800-806`) and a manure-stockpile note (`manure-desk.tsx:381`) |
| Buffer distance, slope, next rain in one panel | no | no | no | No field buffer distance is published; slope and cover are internal inputs to the runoff function (`soil.ts:1430-1466`) |
| Expected loss in dollars | no | no | no | No conversion from kg/ha loss to money on any screen |
| Product oxide content in the picker | partial | partial | no | Product option detail shows price and stock (`action-catalog.ts:1736-1760`, `1900-1917`); the oxide basis is not printed per product |
| Harvest removal receipt reused next season | no | no | no | No removal receipt and no `Use last removal`; removal ratios live engine-side (see core dependencies) |
| Warnings before commit | partial | partial | no | Generic lesson watch text (`action-fields.ts:1118-1121`); no rain, buffer or rate-above-need warning |
| In-dialog receipt | partial | partial | no | Generic receipt with money lines and a `fertilize` flavor line (`action-dialog.tsx:870-981`); no bank before -> after or runoff band |
| The deal before commitment | partial | partial | no | Only the selected target is summarized for fertilize (`action-summary.ts:445-488`) |
| Cash and inventory move once | yes | yes | no | One dispatch per confirm; preview runs on a copy (`action-dialog.tsx:367-376`) |
| Untested field shows `P not tested` / `K not tested` | partial | partial | no | Missing values simply omit the gauge (`crop-desk.tsx:818-838`); fields without advice are skipped (`input-plan.ts:430-433`) |
| Units consistent | partial | partial | no | Rate `lb/ac` (`action-fields.ts:567`), soil P/K `lb/ac` (`crop-desk.tsx:921-926`) and soil pool `kg/ha` (`crop-desk.tsx:1321-1325`) in one card |
| AI runoff/product/rate reason | no | no | partial | Decision trace groups tool calls by domain only (`decision-trace.ts:173-248`); timeline is log text (`AIScreen.tsx:235-289`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- **The runoff evidence exists but is not surfaced.** The field observation already carries `runoffPKgHa` and `runoffKKgHa` (`observe.ts:1177-1178`; `observe-views.ts:3626-3627`), yet no desk reads them; a student can spread P/K before a storm and see nothing until the bank quietly drops.
- **No bank-versus-removal frame.** The gauges show a level and a band (`crop-desk.tsx:803-849`), not what the last crop took out; without removal, "build-up" has no meaning to compare against.
- **No rate authority for P/K.** `deferredNutrientGuidance` returns `recommendation: 'deferred'` because "no calibrated price-ratio rate table is modeled" (`nutrient-timing.ts:203-218`); the wizard cannot honestly default to a maintenance rate until the engine or catalog provides one, so it must say `rate not modelled` rather than invent one.
- **Product choice is not nutrient-aware.** The picker filters categories (`action-fields.ts:1328-1335`) and shows price/stock, but not which nutrient (N, P2O5, K2O) a product carries; a player can pick a nitrogen product for a P/K pass.
- **Untested reads as absent.** A field without a soil test shows no bar at all (`crop-desk.tsx:818-838`), not `P not tested` with a `Soil test` button (`action-catalog.ts:322-330`).
- **Mixed units.** `lb/ac` soil P/K beside `kg/ha` pool figures (`crop-desk.tsx:921-929`, `1321-1325`) makes the runoff kg/ha (if shown) a third unit without a converter.
- **No watercourse proximity.** The field slice publishes no distance to water, so the prompt's `Runoff watch` cannot even be placed on the right fields; the spray setback (`observe-views.ts:805-837`) is a different rule.
- **No deal or receipt.** `actionSummaryLines` has no `fertilize` case (`action-summary.ts:470-487`) and the receipt is generic (`action-dialog.tsx:883-981`).
- **No suggestion.** `suggestions.ts` has no P/K or runoff rule (`suggestions.ts:100-451`).
- **AI cockpit cannot report runoff.** Trace rows carry tool names and error codes only (`decision-trace.ts:192-217`).

## Proposed UX

- **`Soil bank` card per field (Crop desk, beside the N card):** two horizontal bars for P and K with value, sufficiency word (`low` / `target` / `high`) and band; `Last removal: -18 kg P · -24 kg K`; `Runoff last rain: 0.4 kg P · 0.6 kg K` in the same units as the bank; and one primary `Spread P/K`.
- **Rate step:** a choice between `Maintenance (replace last removal)` and `Build up toward target`, each showing what it means; when the engine has no rate table the card says `Rate not modelled yet - enter a rate from your soil test plan` and never pretends a default is advice.
- **Runoff panel:** a small field-to-water strip with slope word, cover word, next rain, and the risk band as a word plus range; when the band is high, `Apply` stays available but the warning is unmissable and the expected loss is shown in kg and dollars with `estimate` beside it.
- **Review block:** bank before -> after in kg, removal estimate, runoff band and expected loss, cost, cash after; each projection labelled `estimate`.
- **Receipt:** field, product, rate, bank before -> after, runoff band, cost, plan-queue day, `Spread another field` beside `Done`.
- **Harvest removal line:** `Nutrient removal · P -18 kg · K -24 kg` in the season report with `Use last removal` prefilling next season's maintenance rate.
- **Empty states:** `No phosphate in the shed` with `Buy`; `P not tested` / `K not tested` with `Soil test this field`.
- **Suggestion:** `Spread P/K before planting · Field 2 has P low` only when a field actually reads low and a product is in stock.
- **AI cockpit:** a `Nutrients` group with each fertilize call, the product nutrient, rate and the runoff band the model read (`0.4 kg P/ha`), plus cost.

## Data and server needs

- Render `runoffPKgHa` / `runoffKKgHa` from the field observation (`observe.ts:1177-1178`; `observe-views.ts:3626-3627`), and publish the slope and cover inputs or a worded summary so the risk panel can explain the number (`soil.ts:1430-1466`).
- Publish distance to water / watercourse id per field if the prompt's proximity warning is to be field-specific; today only spray setbacks exist (`observe-views.ts:805-837`).
- Publish a P/K removal figure per harvest (or last removal per field) so the bank card and `Use last removal` have a source; the ratios are catalog-owned.
- Project the product's nutrient basis (N, P2O5, K2O) into the `product_id` option detail (`action-catalog.ts:1736-1760`).
- Add a `P not tested` / `K not tested` observation state instead of an absent gauge (`crop-desk.tsx:818-838`).
- Provide a maintenance/build-up rate authority (engine or catalog) before the wizard offers a default (`nutrient-timing.ts:203-218`).
- Add a P/K summary to the deal block keyed by `action.id === 'fertilize'` and the receipt details (`action-summary.ts:470-487`; `action-dialog.tsx:902-934`).
- Convert kg/ha losses to dollars with the catalog nutrient price if the expected loss is to be priced.

## Accessibility

- P and K are written `P2O5` and `K2O` with a plain gloss on first use (`glossary.ts:762-766`); rates always carry their unit and follow the setting.
- Risk bands carry words as well as colour; the field-to-water diagram has a text summary and a `role="img"` label.
- The wizard is keyboard-complete, the rate stepper has 44 px targets, and focus returns to the field card on close.
- Reduced motion keeps the bank bars instant.
- At 360 px the bank card, runoff text summary and wizard stack in one column with no horizontal overflow.
- Axe clean with the wizard open; the oxide labels are expanded in the accessible names and the risk band is announced as its word.

## Player mental model and learnability

- **Prerequisites:** the student can read a soil test and knows a crop removes nutrients at harvest; the glossary defines the oxide basis and runoff (`glossary.ts:762-766`, `800-806`).
- **Likely misconception:** any P/K application is a gain. Near water or before heavy rain it can run off, so the runoff panel must price the expected loss next to the bank change.
- **First success:** apply the maintenance rate and see last season's removal prefilled and the bank held at target.
- **Teaching order:** read the bank card, choose maintenance vs build-up, read the runoff risk, apply, read the harvest removal receipt.
- **Safe practice:** a flat, dry field away from the creek for the first application.

## Usability risks

- **Spreading right before heavy rain** - prevention: the runoff band is unmissable and shows expected loss when risk is high; recovery: the wizard offers a dry window or another field without discarding the rate.
- **Treating build-up as always better** - prevention: the bank card shows the cost per kg and the crop's one-season need; recovery: the history trend shows the banked surplus and lets the player drop to maintenance.
- **Losing the removal number for next year** - prevention: the harvest receipt offers `Use last removal`; recovery: it is also stored in History by field and season.
- **A runoff percentage read as a settled loss** - prevention: it is labelled an estimate driven by slope, buffer and forecast, shown as a band; recovery: the harvest report shows the actual bank change.
- **A missing soil-test value read as sufficient** - prevention: `P not tested` / `K not tested` with a soil-test offer instead of a mid-band bar; recovery: the bar fills with the sourced value after the test.
- **Choosing a nitrogen product for a P/K pass** - prevention: the product option names its nutrient basis; recovery: the receipt names the product and its P2O5/K2O content.

## Emotional experience and pacing

- **Before:** a diagnosis - the ground is running down.
- **During:** an investment decision with a visible environmental stake.
- **After:** quiet confidence if the bank rose without runoff; a lesson if the creek took some.
- **Peak and ending:** the harvest removal receipt is the ending - it closes the loop from spread to crop to next year's plan.

## Juice and feedback moments

- **Bank bars rise after spreading** (level 2): the P and K bars step up with the sufficiency word; reduced motion: instant values; sound: none.
- **Runoff risk high** (level 1): the field-to-water strip shows the cover gap and the expected loss; reduced motion: same strip, text summary; sound: none.
- **Removal receipt at harvest** (level 2): the removed kilograms count out beside the bank; reduced motion: final values; sound: none.

## Open questions

- Should runoff risk be shown in kilograms, dollars or both?
- Is a five-year build-up plan too long for a student to feel, and should the bank card show a one-season goal instead?
- How close to the creek should "near water" be for the warning to bite without feeling arbitrary?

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
- [ ] No raw tool name, JSON or product id appears on the P/K surface; products are chosen by name with their P2O5 / K2O content.
- [ ] Rates are bounded, unit-labelled and defaulted, and the runoff figure is labelled an estimate, not a settled loss.
- [ ] The review shows the bank before and after, runoff band and expected loss, cost and cash after together, and spreading ends in a receipt.
- [ ] An untested field shows `P not tested` / `K not tested`, never a mid-band bar; a test names that behaviour.
- [ ] At 360 px the wizard has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The soil bank, uptake and removal maths, runoff thresholds, yield response and expiry rules are engine-owned (`soil.ts:1430-1466`; `crop-nutrients.ts:152-188`).
- Whether a watercourse buffer is a hard block or a priced risk is an engine rule; the UI must show whichever is true.
- Per-bushel removal ratios come from the catalog.
- A calibrated P/K maintenance and build-up rate table does not exist yet; the engine explicitly defers it (`nutrient-timing.ts:203-218`), so the UI must not present a default as agronomic advice.
