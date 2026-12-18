# Phosphate and potash fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported for the soil reading, essentially unsupported for the decision. The Crop desk publishes P and K alongside N in `Nutrient gauges` and `Nutrient check` (soil P/K in lb/ac, sufficiency status, uptake fraction and pH band) (`src/_astro/src/components/game/crop-desk.tsx:808-973`), and the Shop `order-input` path gives real price, stock, cost and cash-after (`src/_astro/src/game/action-summary.ts:78-198`) with P/K soil values passed through by `nutrientAdviceViews` (`src/_astro/src/game/input-plan.ts:527-558`). There is no `Soil bank` card with build-up vs maintenance, no P2O5/K2O content in a product picker, no runoff-risk panel with buffer/slope/forecast and expected loss, no harvest removal receipt, and no AI nutrient timeline. Buffer distances exist elsewhere (label checks, `crop-desk.tsx:1216-1218`; sprayer hygiene, `sprayer-hygiene-card.tsx:187`) but are not tied to P/K spreading. The student can read that P and K are low, but cannot make the build-up/maintenance or near-water choice the prompt describes.

## What the prompt asks for

- Buy/apply P and K as real priced inputs with inventory.
- Soil bank and crop removal side by side, so build-up vs maintenance is a visible choice.
- Runoff as a real risk: near water or before heavy rain, applied P/K can leave the field and the money with them.
- Soil sufficiency tied to yield and the harvest report.
- Best and worst use observable, never hidden.
- Guided Farm: `Soil bank` card in field drawer with P/K bars, `Spread P/K before planting` suggestion, `Runoff watch` alert near water, harvest `Nutrient removal` line.
- Manual: `More tools -> Nutrients` with product picker showing P2O5/K2O content and field soil panel.
- AI cockpit: nutrient timeline with product, rate, runoff risk, cost and model reason.
- Wizard Field -> Product and rate -> Review with maintenance/build-up prefill, bank before/after and runoff band.
- Failure copy: no inventory, frozen field, would wash into creek, product lacks K2O.
- Accessibility: P2O5/K2O plain-language gloss, unit-labelled rates, word risk bands, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil P/K bars with sufficiency word | yes | partial | no | `crop-desk.tsx:823-849`, `:921-940` |
| Last removal shown on bank card | no | no | no | no removal projection in `input-plan.ts:527-558` |
| Buy P/K with price + cash after | yes | yes | no | `orderLines` `action-summary.ts:78-198`; `ShopDialog` `GameScreen.tsx:1260` |
| Product picker with P2O5/K2O content | no | partial | no | products carry name/unit/price only `action-summary.ts:92-149` |
| Apply P/K via field wizard | partial | partial | no | `fertilize` chore `action-catalog.ts:225-233` |
| Build-up vs maintenance prefill | no | no | no | no removal-based default |
| Runoff risk panel with expected loss | no | no | no | no P/K runoff view; buffer exists elsewhere `crop-desk.tsx:1216-1218` |
| Harvest nutrient removal receipt | no | partial | no | generic lot attribution `crop-desk.tsx:1383-1387` |
| `Spread P/K` / `Runoff watch` suggestion | no | no | no | generic hints only `suggestions.ts:431-441` |
| Inventory card / history | partial | partial | no | on-hand in `orderLines` `action-summary.ts:103-142` |
| Frozen / creek refusal copy | partial | partial | no | generic codes `language.ts:1064-1079` |
| AI nutrient timeline | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No soil-bank card with removal.** `Nutrient gauges` shows one snapshot per nutrient with a target band (`crop-desk.tsx:823-849`) and `Nutrient check` shows soil P/K and sufficiency (`crop-desk.tsx:921-940`), but no "Last removal: -18 kg P, -24 kg K" line and no build-up target - the central build-up/maintenance choice has no data.
- **No P2O5/K2O in the product picker.** `orderLines` reads name, unit, base price and stock (`action-summary.ts:92-149`); `fertilise_field` takes a generic `product_id`/`rate_lb_ac` (`action-catalog.ts:225-233`), so a K-free product cannot be flagged before purchase.
- **No runoff panel.** Buffer distances appear as pesticide label checks (`crop-desk.tsx:1216-1218`) and sprayer hygiene (`sprayer-hygiene-card.tsx:187`), and the Water desk records drainage facts (`water-desk.tsx:1903-1908`), but nothing prices expected P/K loss from slope, buffer and forecast before spreading.
- **No removal receipt.** `FieldPerformanceCard` attributes losses generically (`crop-desk.tsx:1383-1387`); there is no `Use last removal` reuse for next season.
- **No application deal preview.** `actionSummaryLines` has no fertilize case (`action-summary.ts:466-483`) and optional inputs collapse (`action-dialog.tsx:637-646`), so bank after, removal estimate and runoff band are absent before Review.
- **No unit setting across the view.** P/K soil values print in lb/ac (`crop-desk.tsx:926-932`) while the prompt expects the player's kg/ha or lb/ac setting.
- **No AI timeline** (`AIScreen.tsx:432`, `log-panel.tsx:239`).

## Proposed UX

- **Soil bank card** in the field drawer: two bars for P and K with current value, sufficiency band and `low/target/high` word, plus `Last removal: -18 kg P, -24 kg K` and a `Spread before planting` action; reuse `nutrientGauges`/`nutrientAdviceViews` (`crop-desk.tsx:718-719`).
- **Runoff risk panel**: a field-to-water text summary with buffer distance, slope, next rain and a `Low/Medium/High` band; when high, show expected loss in kg and dollars as an `estimate` and keep `Apply` available with the warning unmissable. Source buffer data from the label-check pattern (`crop-desk.tsx:1216-1218`), not a new desk.
- **Application wizard** (Field -> Product and rate -> Review) reuses the action dialog (`action-dialog.tsx:471-505`): product picker naming P2O5/K2O content and price, rate stepper in the player's unit defaulting to maintenance (last removal) or build-up target, and a Review block with bank before/after, removal estimate, runoff band and expected loss, cost and cash after together.
- **Inventory card** with P2O5/K2O on hand, average price and expiry; buy shortcut reuses `orderLines` (`action-summary.ts:78-198`).
- **Harvest removal receipt** closes the loop and offers `Use last removal` for next season, stored in History by field/season; add a `Spread P/K before planting` and `Runoff watch` suggestion to `suggestions.ts`.
- **Failure copy**: `No phosphate in inventory` (offers Buy, keeps form), `Field frozen - spreading not possible` (next window), `Would wash into the creek` (buffer gap + dry window), `That product does not contain K2O` (correct product).
- **Guided / Manual / AI**: Manual keeps the schema form in `More tools -> Nutrients`; AI gets a level 0-1 nutrient timeline with product, rate, runoff risk, cost and the model's reason.

## Data and server needs

- Publish a soil-bank projection per field with P/K value, sufficiency band and last season's removal; `nutrientAdviceViews` currently carries soil P/K and sufficiency only (`input-plan.ts:527-558`).
- Publish P2O5/K2O content per product in the product view used by `orderLines` (`action-summary.ts:92-149`).
- Publish a runoff quote from slope, buffer distance and forecast with an expected-loss estimate and band, labelled `estimate`.
- Publish a per-field harvest removal receipt with `Use last removal` support.
- Publish expiry and average cost per product.
- Redaction: product/field ids in disclosures; visible copy uses product name with P2O5/K2O content and field name.

## Accessibility

- P and K are written `P2O5`/`K2O` with a plain-language gloss on first use; expand them in the label's accessible name.
- Rates follow the unit setting (kg/ha or lb/ac) and always show the unit; P/K soil values currently print lb/ac (`crop-desk.tsx:926-932`).
- Risk bands carry words as well as colour; the field-to-water diagram has a text summary.
- Wizard is keyboard-complete with focus returning to the field card; Escape keeps a discard guard (`action-dialog.tsx:446-463`).
- Reduced motion keeps bank bars instant (`global.css:216`).
- At 360 px the bank card, runoff text summary and wizard stack in one column with 44 px steppers; axe clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** the student can read a soil test and knows a crop removes nutrients at harvest.
- **Likely misconception:** any P/K application is a gain. Near water or before heavy rain it can run off; the runoff panel must price expected loss beside the bank change.
- **First success:** apply the maintenance rate, see last season's removal prefilled, and hold the bank at target.
- **Teaching order:** read the bank card, choose maintenance vs build-up, read runoff risk, apply, read the harvest removal receipt.
- **Safe practice:** a flat, dry field away from the creek for the first application; no such tutorial exists today.

## Usability risks

- **Spreading right before heavy rain** - prevention: unmissable runoff band with expected loss; recovery: wizard offers dry window or another field without discarding the rate.
- **Treating build-up as always better** - prevention: bank card shows cost per kg and one-season need; recovery: history trend shows banked surplus.
- **Trust risk - runoff percentage read as settled** - prevention: label an estimate driven by slope/buffer/forecast with a range; recovery: harvest report shows actual bank change.
- **Missing soil-test value read as sufficient** - prevention: `P not tested`/`K not tested` and offer a soil test instead of a mid-band bar (the planner omits absent values today, `input-plan.ts:605-617`); recovery: sourced value fills after the test.
- **Disabled `Apply` with no visible reason** - prevention: frozen-field or no-inventory reason on the button face; recovery: next window or Buy keeps the form.

## Emotional experience and pacing

- **Before:** a diagnosis - the ground is running down.
- **During:** an investment decision with a visible environmental stake; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** quiet confidence if the bank rose without runoff; a lesson if the creek took some.
- **Peak and ending:** the harvest removal receipt is the ending - it closes spread -> crop -> next year's plan. Remove the feeling that any spreading is automatically good.

## Juice and feedback moments

- **Bank bars rise** (level 2): P and K bars step up with the sufficiency word; reduced motion: instant values; sound: none.
- **Runoff risk high** (level 1): field-to-water text shows buffer gap and expected loss; reduced motion: same; sound: none.
- **Removal receipt at harvest** (level 2): removed kilograms count out beside the bank; reduced motion: final values; sound: none.

## Open questions

- Should runoff risk be shown in kilograms, dollars, or both?
- Is a five-year build-up plan too long for a student, and should the bank show a one-season goal?
- How close to the creek should "near water" be for the warning to bite without feeling arbitrary?

## Acceptance criteria

- [ ] A student can explain build-up vs maintenance after one application without reading a tool name or JSON.
- [ ] Runoff risk and expected cost are visible before spreading, especially near water.
- [ ] The harvest removal receipt can be reused as next season's rate.
- [ ] Soil P and K visibly rise and the crop responds in the season report.
- [ ] Cash and inventory move exactly once; rejections are non-destructive.
- [ ] Product picker names P2O5/K2O content; no raw product id appears.
- [ ] Rates are bounded, unit-labelled and defaulted; runoff is labelled an estimate.
- [ ] Review shows bank before/after, runoff band, expected loss, cost and cash after together, ending in a receipt.
- [ ] An untested field shows `P not tested`/`K not tested`, never a mid-band bar.
- [ ] At 360 px the wizard has no overflow and axe is clean.
- [ ] A test would fail if a K-free product were offered for a K application or a missing value read as sufficient.

## Core dependencies (out of scope)

- Soil bank, uptake/removal maths, runoff thresholds, yield response and expiry rules are engine-owned; the UI publishes their outcomes (`input-plan.ts:527-558`).
- Whether a watercourse buffer is a hard block or a priced risk is an engine rule; the UI must show whichever is true.
- Per-bushel removal ratios come from the catalog.
- The P/K application quote with bank-after and runoff estimate must be published by the server; the current fertilize form has none (`action-catalog.ts:225-233`).
- Harvest nutrient removal must be projected; only generic loss attribution exists today (`crop-desk.tsx:1383-1387`).
