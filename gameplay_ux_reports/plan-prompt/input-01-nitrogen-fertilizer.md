# Nitrogen fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-01-nitrogen-fertilizer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - nitrogen is a real priced input with a real application tool, MRTN bands, split-pass efficacy, leaching and burn in the engine, and a nutrient gauge in the dashboard, but the Guided form hides the product and rate, shows no retention or risk preview, and the harvest report never connects the season's nitrogen to a yield outcome.

## What the prompt asks for

- Let the player shop, store and apply nitrogen as a real input with a real price and real inventory.
- Show the field's nitrogen need from soil and crop stage, and let the player choose rate, timing and method.
- Reward good use: the right rate in the right window, split across passes, is retained by the crop.
- Punish bad use visibly: over-application burns and leaches, late application wastes money, and the harvest report shows the difference.
- Connect every application to a harvest outcome, not just to a soil number.
- Guided Farm: a `Nitrogen` card in Shop > Inputs, a `Nutrient check` chip on the crop card, a `Sidedress N` suggestion with days left, an application card in the plan queue and a harvest `Nutrition` line in the season report.
- Manual: More tools -> Nutrients -> `Buy fertilizer` / `Apply fertilizer`, a schema form with field, product, rate, method and timing, and a soil panel with available N.
- AI cockpit: a `Nutrition` timeline listing each rate, retention estimate, cost and the model's stated reason.
- Core loop: notice low N -> read the panel -> plan a rate and method -> confirm cost and inventory -> see soil N rise and the harvest response -> decide on a second pass.
- Actions: buy N, apply N, plan a split, scout deficiency, view soil test, cancel a queued pass.
- Screens: nutrient panel with an N gauge and stage target band, a 3-step application wizard, a retention preview with single vs split and a leaching bar, an inventory card, history and an empty state.
- Feedback: cost, retained N estimate, burn risk, leaching risk and days left before commitment; inventory and cash down once; soil N rises by the retained amount, not the applied amount.
- Warnings: rate over the crop target, window closing, heavy rain leaching risk.
- Progression: unlock with the first crop, three tutorials, then variable rate, a saved two-pass template and a stewardship badge.
- Failure: no inventory, window closed, field not planted, expired product - each keeps the form filled and consumes nothing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy and store nitrogen | partial | partial | no | catalog `fertilizer-n` at $0.55/lb (`fertilizer.json:6-16`); Shop inputs list shows name and category but no price, unit or stock (`shop-dialog.tsx:53-73`, `:158-189`); inventory is projected with quantity, unit and value (`observation.ts:1082-1117`) |
| Read soil N and stage need | partial | partial | no | field status carries `soil.nitrogenKgHa` (`observability.ts:590-600`); the Crop desk gauge renders the value (`crop-desk.tsx:339-385` via `input-plan.ts:204-254`) but the field reports no target band, so no `low/ok/high` word appears |
| Choose product, rate, method, timing | no | partial | no | `fertilise_field` accepts product, `rate_lb_ac`, `growth_stage_at_application` and `incorporation_planned` (`field-work.ts:588-601`); the Guided action supplies only the field target, everything else sits behind Expert JSON (`action-catalog.ts:96-104`, `action-dialog.tsx:200-210`); Manual renders the full schema (`PlayScreen.tsx:197-212`) |
| Retention preview (single vs split) | no | no | no | split efficacy 0.67 / 0.75 / 1.0 exists (`nutrient-timing.ts:244-267`) but no surface compares passes |
| Leaching risk from weather | no | partial | no | wet-spring retention and urea incorporation are engine functions (`nutrient-timing.ts:35-53`, `:106-130`); the fertilize order result carries `splitNote`, warnings and fall-N `retentionFactor` (`registry-work-orders.ts:1430-1434`, `:1672`, `:1760-1772`), but no preview surface reads them |
| Burn risk from over-application | no | no | no | salt burn is computed (`crop-nutrients.ts:276-306`); no UI warns before a pass |
| MRTN recommendation | no | partial | no | calibrated bands 135-160 lb/ac after soybean and 185-218 after corn (`nutrient-recommendations.ts:42-55`); tool `get_corn_mrtn_n_rate_band` exists (`observe.ts:690-770`) but has no Guided card or suggestion |
| Credits itemized (legume, cover, organic matter) | no | partial | no | soybean 40, cover crop 38, corn-on-corn uplift 54, organic matter 15/point capped at 45 (`nutrient-recommendations.ts:182-276`); only inside tool output |
| N window and late-pass refusal | no | partial | no | top-dress cutoff stages (`nutrient-timing.ts:269-284`); engine refuses past the window, but the Guided form shows no close date |
| Harvest nutrition line | no | no | no | harvest details carry soil N and uptake (`crop-completion-harvest.ts:538-539`, `:826-828`); the season recap has only summary, money, score, decisions and next (`season-recap.ts:295-303`) |
| AI nutrition timeline | no | no | no | the AI cockpit is a log stream (`AIScreen.tsx:160-213`); the grouped trace on RunDetail lists `fertilise_` calls under crops (`decision-trace.ts:63`, `RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The guided application form asks for nothing. The tool schema has no `required` list, so `deriveInputs` produces only the field target; `product_id` and `rate_lb_ac` are not even shown as optional (`action-catalog.ts:96-104`, `:1157-1186`, `action-dialog.tsx:189-210`). Without the Expert JSON drawer the pass cannot be filled in.
- The gauge has no agronomy. `nutrientGauges` can show a band only when the field payload reports one (`input-plan.ts:204-254`), but `get_field_status` publishes bare soil values (`observability.ts:590-600`), so the N gauge is a number with no target and no status word.
- The MRTN band, the credits and the stage cutoff are engine-visible (`nutrient-recommendations.ts:42-276`, `nutrient-timing.ts:269-284`) but only through Manual tools; nothing in Guided Farm says what rate to use or when the window closes (`observe.ts:690-770`).
- The split-pass lesson is unavailable: efficacy falls to 0.67 for a single pass and rises to 1.0 only for two distinct stages (`nutrient-timing.ts:244-267`), and the form never asks for a stage or offers to queue both passes.
- Leaching and burn are silent before commitment. The engine computes burn (`crop-nutrients.ts:276-306`) and weather-driven loss (`nutrient-timing.ts:35-53`), but the dialog has no risk bars and the alert list has no nutrient warning.
- The shop cannot show `$0.55/lb`, the product unit or current stock (`shop-dialog.tsx:53-73`), and the Order flow opens a form with no quantity input; the handler rejects `quantity <= 0` (`input-market.ts:616-622`), so a first order fails unless the player finds the JSON editor.
- No `Sidedress N` suggestion: `suggestions.ts` has no nutrient rule, and the tutorial has only plant/tend/harvest/sell/day-7 objectives (`tutorial.ts:75-106`).
- No inventory card for fertilizer: the Crop inputs card shows seed lots, amendments and spray labels but no N/P/K stock (`crop-desk.tsx:262-567`).
- The harvest connection is missing: the yield response is settled in the engine, but the report and season recap show no `Nutrition` line (`season-recap.ts:295-303`).
- The handbook has no `nitrogen`, `leaching`, `split application` or `MRTN` entry (`glossary.ts` term list), and `language.ts` has no nutrient refusal copy (`language.ts:3-30`).

## Proposed UX

- **Crop desk > Nutrient check drawer (per field):** an N gauge with the value in `lb/ac` (or `kg/ha`), a stage target band, a word (`low`, `on target`, `high`), the MRTN band for the rotation, and a credit breakdown line (`Soybean credit 40 · Organic matter 30 · Cover crop 38`). One field at a time, opened from a `Nutrient check` chip on the field card.
- **Nitrogen card in Shop > Inputs:** `Nitrogen fertilizer · $0.55/lb · 1,240 lb in the shed`, with `Order` opening a quantity sheet (`500 lb = $275`) and the delivery day. The price is real, the unit is shown, and there is no fake discount.
- **Application wizard, 3 steps:** `Field` (with current N, stage, days left in window) -> `Rate & timing` (rate input with the recommended band, `Use MRTN 148 lb/ac`, method `Broadcast / Incorporated / Split`, and a `Plan a split` toggle) -> `Review` (cost, retained N, burn risk, leaching risk, inventory after).
- **Retention preview:** `Single pass: 67% retained - Split pass: 100% retained` with the two bars side by side and a `Why?` line: `A single early pass leaches before peak demand.` Values are labelled `estimate`; the settled soil change appears after the pass.
- **Leaching risk bar:** driven by soil texture and the 7-day forecast, with words `Low / Medium / High` and a sentence (`Heavy rain in 2 days - leaching risk high`). Under reduced motion the bar is static but the words stay.
- **Burn warning:** when the rate exceeds the crop target, `Rate is 1.4x the crop target - burn risk` with the target and the capped alternative. The button stays available for an informed choice, matching the engine's warn-then-settle behaviour.
- **Plan-queue card:** after confirm, `Sidedress N · Field 4 · 120 lb/ac · Day 42` with `Cancel` while it is still queued, and the inventory line `-6,000 lb`.
- **Field delta card after the pass:** `Applied 120 lb/ac · Retained 80 lb/ac · Soil N 18 -> 62 lb/ac` so the player sees retained, not applied, credited.
- **Harvest Nutrition line:** in the lot report and season recap: `N available through the season: 142 lb/ac · Yield response: +11 bu/ac · Retention 71%`. Attribute carefully and label it an estimate.
- **Empty state:** `No nitrogen in the shed` with `Buy nitrogen`.
- **Manual:** keep the full form; add the same read-only retention/risk panel above it so JSON fields have meaning.
- **AI cockpit:** a `Nutrition` row per field in the run summary: rate, stage, retention estimate, cost and the model's reason, grouped from transcript tool entries (`decision-trace.ts:63`).

## Data and server needs

- Include `fertilizer-n`, `-p2o5` and `-k2o` price, unit, supplier and stock in the product projection; today it is only id, name and category (`observation.ts:1168-1177`).
- Project the MRTN band and the credit breakdown per field (they are pure engine functions, `nutrient-recommendations.ts:42-276`), plus the N window close day (`nutrient-timing.ts:269-284`) into `TurnContext`.
- Add a `nitrogen` slice to the preview payload for `fertilise_field`: retained N, split comparison, burn risk, leaching risk, inventory after. `field_work` accepts `dry_run` (`input-schema-fallbacks.ts:333-345`).
- Expose the stage target band in the field status so `nutrientGauges` can render `low/ok/high` (`input-plan.ts:204-254`).
- Carry a harvest nutrition summary from the settled lot into the report and season recap (`crop-completion-harvest.ts:538-539`, `:826-828`, `season-recap.ts:295-303`).
- Add catalog actions `buy-nitrogen` and `apply-nitrogen` with `product_id`, `rate_lb_ac` and `growth_stage_at_application` as visible inputs (`action-catalog.ts:96-104`).

## Accessibility

- Rates show `lb/ac` or `kg/ha` following the setting, always with the unit; the retention bars carry a numeric label.
- Risk bars carry a word label (`Low`, `Medium`, `High`) as well as colour.
- The rate input is keyboard-friendly with step buttons and `Use MRTN`, and the split toggle is a real checkbox with an associated explanation.
- Reduced motion replaces gauge animation with an instant value update.
- Long application histories collapse to a per-season summary.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop needs nitrogen and that a soil test reports available N.
- **Likely misconception:** more nitrogen is always more yield. The preview must show burn above the crop target and leaching below it, and the soil gauge must rise by the retained amount, not the applied amount.
- **First success:** apply one pass at the recommended rate and see retained N credited to the soil.
- **Teaching order:** read the nutrient panel -> choose a rate within the band -> apply one pass -> compare split vs single retention -> read the harvest nutrition line.
- **Safe practice:** a low-stakes field early in the season where an over-application warns before it burns.

## Usability risks

- **Applying outside the nitrogen window** - prevention: the suggestion shows days left and the wizard shows the close date; recovery: the refusal names the closed window and offers the next open field or crop.
- **Losing a filled form when inventory is empty** - prevention: the shortfall is checked inline; recovery: `Buy 500 lb` keeps every rate and field value.
- **Trust risk: treating the retention preview as exact** - prevention: label it an estimate and show split and single side by side; recovery: the harvest nutrition line reconciles what the season actually delivered.

## Emotional experience and pacing

- **Before:** worry at a pale, knee-high crop.
- **During:** analysis and intent - rate, timing, method, weather.
- **After:** either the rows go dark green or the report explains why the response was small; both are informative.
- **Peak and ending:** the harvest nutrition line is the ending; the green-up is the pleasant middle, not the proof. Remove the feeling that N is a blind purchase.

## Juice and feedback moments

- **Application queued** (level 1): the plan-queue card appears with the scheduled day and inventory drops; reduced motion: instant card; sound: none.
- **Crop greens up after the pass** (level 3, milestone): the field tile deepens over a few days; reduced motion: a stage chip change instead of colour; sound: none.
- **Rate out of band** (level 1, decision surface): the warning bar names `1.4x the crop target - burn risk`; reduced motion: same; sound: none.

## Open questions

- Should the player see a single N-need number or a range with weather-driven uncertainty?
- Does the split-pass comparison teach retention better as a bar or as dollars?
- At harvest, how strongly should the report attribute yield to nitrogen without overclaiming?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy nitrogen, apply it, and explain why the rate and timing were good or bad.
- [ ] The preview shows both retention and leaching risk before the pass is queued.
- [ ] A split application visibly retains more than one large pass in the preview.
- [ ] Over-application and out-of-window attempts are warned or refused with a specific reason.
- [ ] The harvest report connects the season's nitrogen to a yield outcome.
- [ ] Inventory and cash move exactly once per purchase or application, and no rejected action consumes either.

## Core dependencies (out of scope)

- The uptake curve, retention model, burn and leaching penalties, yield response and expiry rules are engine-owned (`crop-nutrients.ts:276-306`, `nutrient-timing.ts:244-267`, `fertilizer.ts:31-84`).
- A published maximum application rate does not exist in the core; until it does the UI can only warn, not promise a hard limit.
- Reference crop nitrogen needs and removal rates come from the catalog (`nutrient-recommendations.ts:42-55`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - amendment profile drawer/picker
- **Still open** (this report's own Gaps):
  - The guided application form asks for nothing. The tool schema has no `required` list, so `deriveInputs` produces only the field target; `product_id` and `rate_lb_ac` are not even shown as optional (`action-catalog.ts:96-104`, `:1157-1186`, `action-dialog.tsx:189-210`). Without the Expert JSON drawer the pass cannot be filled in. - still open
  - The gauge has no agronomy. `nutrientGauges` can show a band only when the field payload reports one (`input-plan.ts:204-254`), but `get_field_status` publishes bare soil values (`observability.ts:590-600`), so the N gauge is a number with no target and no status word. - still open
  - The MRTN band, the credits and the stage cutoff are engine-visible (`nutrient-recommendations.ts:42-276`, `nutrient-timing.ts:269-284`) but only through Manual tools; nothing in Guided Farm says what rate to use or when the window closes (`observe.ts:690-770`). - still open
  - The split-pass lesson is unavailable: efficacy falls to 0.67 for a single pass and rises to 1.0 only for two distinct stages (`nutrient-timing.ts:244-267`), and the form never asks for a stage or offers to queue both passes. - still open
  - Leaching and burn are silent before commitment. The engine computes burn (`crop-nutrients.ts:276-306`) and weather-driven loss (`nutrient-timing.ts:35-53`), but the dialog has no risk bars and the alert list has no nutrient warning. - still open
  - The shop cannot show `$0.55/lb`, the product unit or current stock (`shop-dialog.tsx:53-73`), and the Order flow opens a form with no quantity input; the handler rejects `quantity <= 0` (`input-market.ts:616-622`), so a first order fails unless the player finds the JSON editor. - still open
  - No `Sidedress N` suggestion: `suggestions.ts` has no nutrient rule, and the tutorial has only plant/tend/harvest/sell/day-7 objectives (`tutorial.ts:75-106`). - still open
  - No inventory card for fertilizer: the Crop inputs card shows seed lots, amendments and spray labels but no N/P/K stock (`crop-desk.tsx:262-567`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The harvest connection is missing: the yield response is settled in the engine, but the report and season recap show no `Nutrition` line (`season-recap.ts:295-303`). - still open
  - The handbook has no `nitrogen`, `leaching`, `split application` or `MRTN` entry (`glossary.ts` term list), and `language.ts` has no nutrient refusal copy (`language.ts:3-30`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
