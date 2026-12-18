# Nitrogen fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-01-nitrogen-fertilizer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on the diagnosis side, thin on the decision side. The Crop desk publishes a `Nutrient check` (soil N/P/K in lb/ac, sufficiency status, MRTN band and rotation credits) and a `Nitrogen planner` with soil nitrate/ammonium pools, uptake fraction, daily N flux and a leaching warning (`src/_astro/src/components/game/crop-desk.tsx:856-973`, `:1252-1381`, backed by `src/_astro/src/game/input-plan.ts:527-649`); the `fertilize` chore maps to `fertilise_field` with product/rate inputs (`src/_astro/src/game/action-catalog.ts:225-233`), the Shop `order-input` path has a real deal preview (unit price, on-hand, cost and cash-after) (`src/_astro/src/game/action-summary.ts:78-198`), and the receipt stage names fertilize (`action-dialog.tsx:1033`). What is missing: no retained-N or burn-risk preview, no single-vs-split retention comparison, no window-countdown or `Sidedress N` suggestion (`suggestions.ts` has none), no harvest nutrition line named on the dashboard, and no AI nutrition timeline. The dashboard teaches the soil reading but not the decision the prompt is about.

## What the prompt asks for

- Shop, store and apply nitrogen with real price and inventory.
- Show field N need from soil and crop stage; let player choose rate, timing, method.
- Reward right rate/window/split with crop retention; punish over-application, leaching and late use visibly.
- Connect every application to a harvest outcome, not just a soil number.
- Guided Farm: `Nitrogen` card in Shop > Inputs, `Nutrient check` chip, `Sidedress N` suggestion, plan-queue application card, harvest `Nutrition` line.
- Manual: `More tools -> Nutrients -> Buy/Apply fertilizer` schema form with field/product/rate/method/timing and soil panel.
- AI cockpit: `Nutrition` timeline with rate, retention estimate, cost and model reason.
- Three-step wizard (Field -> Rate & timing -> Review) with recommended band, method explanations and retention preview (`Single: 55%` vs `Split: 71%`).
- Bounded rate stepper in lb/ac or kg/ha defaulting to band midpoint, clamped on blur with an out-of-band explanation; pickers with human labels.
- Failure copy: no inventory, window closed, field not planted, product expired, rejected action consumes nothing.
- Accessibility: unit-labelled rates, word risk labels, keyboard stepper, reduced motion, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil N / nutrient check chip | yes | partial | no | `crop-desk.tsx:856-973`; `input-plan.ts:527-649` |
| MRTN band + rotation credits | yes | partial | no | `crop-desk.tsx:941-947`, `:1332-1346` |
| Leaching warning on N flux | partial | partial | no | `crop-desk.tsx:1347-1359` |
| Buy nitrogen with price + cash after | yes | yes | no | Shop `orderLines` `action-summary.ts:78-198`; `ShopDialog` `GameScreen.tsx:1260` |
| Apply nitrogen via field wizard | partial | partial | no | `fertilize` chore `action-catalog.ts:225-233`; generic form `action-dialog.tsx:628-646` |
| Retained-N / burn-risk preview | no | no | no | no deal lines for fertilize `action-summary.ts:466-483` |
| Single vs split retention comparison | no | no | no | noted as work-order-only `input-plan.ts:563-565`, `crop-desk.tsx:1369-1374` |
| Days-left window / sidedress suggestion | no | no | no | generic deadline hint `suggestions.ts:431-441` |
| Out-of-band rate warning | no | partial | no | schema min/max only `schema-form.tsx:440-452` |
| Harvest nutrition line | partial | partial | no | generic lot attribution `crop-desk.tsx:1383-1387`; no N line |
| Inventory card / history | partial | partial | no | on-hand in `orderLines` `action-summary.ts:103-142` |
| AI nutrition timeline | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No application deal preview.** Opening `fertilize` uses the generic action dialog; optional `product_id`/`rate_lb_ac` (`action-catalog.ts:232`) can collapse into `More options` (`action-dialog.tsx:637-646`), and `actionSummaryLines` has no fertilize case (`action-summary.ts:466-483`), so retained N, burn risk, leaching risk and cash after are not shown before Review.
- **No split comparison on the dashboard.** The planner explicitly says "Split staging is decided in the fertilize work-order preview" (`input-plan.ts:563-565`, `crop-desk.tsx:1369-1374`), but that preview does not surface in the GameScreen flow.
- **Leaching is a flux line, not a decision risk.** The warning appears only when `leachingKgHa > 0` (`crop-desk.tsx:1350-1358`) with no coming-rain driver or expected loss band.
- **No window countdown or suggestion.** `suggestions.ts` offers plant/sprayer-residue/seed-lot/deadline hints only (`:138-144`, `:325-358`, `:431-441`); no `Sidedress N`.
- **Harvest attribution is generic.** `FieldPerformanceCard` uses `attributeLosses` (`crop-desk.tsx:1383-1387`) but does not name a nitrogen nutrition line reconciling the season.
- **Rate input has schema bounds only.** `schema-form.tsx:440-452` sets min/max/step from the schema; there is no band midpoint default, `lb/ac` chip on the visible form, or out-of-band explanation ("1.4x crop target - burn risk").
- **No unit setting on the N view.** `NitrogenPlanner` mixes kg/ha pools with lb/ac advice (`crop-desk.tsx:921-946`, `:1329-1335`); the prompt asks for one setting.
- **No AI nutrition timeline** (`AIScreen.tsx:432`, `log-panel.tsx:239`).

## Proposed UX

- **Nitrogen card** in Shop > Inputs reuses `orderLines` (`action-summary.ts:78-198`) with product name, unit price, units on hand and `Cost for N est.`/`Cash after`; add an inventory card with average cost and expiry.
- **Nutrient check chip** on the crop/field card reuses `nutrientGauges`/`nutrientAdviceViews` (`crop-desk.tsx:718-719`, `:856-973`) with `low/on target/high` in words and a `?` glossary for N/MRTN.
- **Application wizard** (Field -> Rate & timing -> Review) reuses the action dialog (`action-dialog.tsx:471-505`): field/product/method/timing pickers by human name, a rate stepper in the player's unit defaulting to the MRTN band midpoint with `Cover the need` and `Reset to recommended`, and a visible `lb/ac` or `kg/ha` chip.
- **Retention preview** on Review: `Single pass: 55% retained est.` vs `Split pass: 71% retained est.`, burn-risk band above target and leaching-risk band below it with coming rainfall, cost and cash after in one block.
- **Sidedress suggestion** added to `suggestions.ts` with days left in the window; the plan-queue card reuses `PlanTray` (`GameScreen.tsx:1132`) and names the scheduled day.
- **Receipt** stays on screen with field, product, rate, retained-N estimate, cost, inventory left and scheduled day, plus `Apply another pass` (reuse `ReceiptStage`, `action-dialog.tsx:1043-1060`).
- **Harvest nutrition line** reconciles seasonal N available to yield response and labels it an estimate with the actual result.
- **Guided / Manual / AI**: Manual keeps the schema form in `More tools -> Nutrients`; AI gets a level 0-1 `Nutrition` timeline with rate, retention estimate, cost and the model's reason.

## Data and server needs

- Publish a nitrogen application quote with retained-N estimate, burn risk, leaching risk, coming rainfall, cost and inventory after, so the Review step can show a real deal.
- Publish a single-vs-split retention comparison with both numbers labelled `estimate`.
- Publish crop-stage N target and window close day; an untested field must publish `N not tested`, not a numeric default (the planner omits absent values today, `input-plan.ts:605-617`).
- Publish a harvest nutrition attribution line (N available -> yield response) distinct from generic loss attribution (`crop-desk.tsx:1383-1387`).
- Publish expiry and average cost per product for the inventory card.
- Redaction: product/field ids in disclosures; visible copy uses product and field names with their units.

## Accessibility

- Rates show `lb/ac` or `kg/ha` following the unit setting, always with the unit; the current view mixes kg/ha and lb/ac (`crop-desk.tsx:1329-1335`).
- Risk bars carry `Low`/`Medium`/`High` words as well as colour; `MetricGauge` (`game-ui.tsx:138-202`) and badges (`crop-desk.tsx:818-820`) are the pattern.
- Rate input is keyboard-friendly with step buttons and reset to band; schema min/max already exist (`schema-form.tsx:440-452`).
- Reduced motion replaces gauge animation with instant value updates (`global.css:216`).
- Histories collapse to per-season summaries; at 360 px the three wizard steps and retention preview stack with 44 px steppers; axe clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** a crop needs nitrogen; a soil test reports available N.
- **Likely misconception:** more nitrogen is always more yield. The preview must show burn above target and leaching below, with retained - not applied - N rising in the soil.
- **First success:** apply one pass at the MRTN band midpoint and see retained N credited to the soil, not the full applied amount.
- **Teaching order:** read nutrient panel, choose in-band rate, apply one pass, compare split vs single retention, read harvest nutrition line.
- **Safe practice:** a low-stakes field early in the season where over-application warns before it burns; no nitrogen tutorial exists today.

## Usability risks

- **Applying outside the window** - prevention: suggestion shows days left and wizard shows close date; recovery: refusal names the closed window and offers the next open field/crop.
- **Losing a filled form when inventory is empty** - prevention: check shortfall inline in `orderLines` (`action-summary.ts:151-162`); recovery: `Buy 500 lb` keeps rate and field.
- **Trust risk - retention preview read as exact** - prevention: label both values `estimate`; recovery: harvest nutrition line reconciles actual delivery.
- **Missing soil N read as zero** - prevention: `N not tested` wording and no numeric default (`input-plan.ts:605-617`); recovery: gauge fills with a sourced number after a test.
- **Method default cannot run today** - prevention: unavailable methods stay listed with reason and default skips them; recovery: offer the next usable method or machine.

## Emotional experience and pacing

- **Before:** worry at a pale, knee-high crop.
- **During:** analysis and intent - rate, timing, method, weather; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** either rows go dark green or the report explains a small response; both are informative.
- **Peak and ending:** the harvest nutrition line is the ending; green-up is the pleasant middle, not the proof. Remove the feeling that more is always better.

## Juice and feedback moments

- **Application queued** (level 1): plan-queue card appears with scheduled day and inventory drops; reduced motion: instant; sound: none.
- **Crop greens up** (level 3): field tile deepens over a few days; reduced motion: stage chip change; sound: none.
- **Rate out of band** (level 1): warning names `1.4x crop target - burn risk`; reduced motion: same; sound: none.

## Open questions

- Should the player see one N-need number or a weather-driven range?
- Does the split comparison teach retention better as a bar or as dollars?
- How strongly should the harvest report attribute yield to nitrogen without overclaiming?

## Acceptance criteria

- [ ] A student can buy, apply and explain why rate/timing were good or bad without reading a tool name or JSON.
- [ ] The preview shows retention and leaching risk before the pass is queued.
- [ ] A split application visibly retains more than one large pass in the preview.
- [ ] Over-application and out-of-window attempts are warned or refused with a specific reason.
- [ ] The harvest report connects the season's nitrogen to a yield outcome.
- [ ] Inventory and cash move exactly once per action; no rejection consumes them.
- [ ] Rate is bounded, unit-labelled, defaults to the band and explains an out-of-band value.
- [ ] Review shows soil N now, retained estimate, risk bands, cost and cash after together, ending in a receipt.
- [ ] An untested field shows `N not tested`, not a numeric default.
- [ ] At 360 px the wizard has no overflow and axe is clean.
- [ ] A test would fail if a split pass were shown as retaining less than a single pass.

## Core dependencies (out of scope)

- Uptake/retention model, burn and leaching penalties, yield response and expiry rules are engine-owned (`input-plan.ts:527-558` reads published pools/flux).
- No hard maximum application rate exists in core; the UI can only warn until one is published.
- Reference crop N needs and removal rates come from the catalog (`crop-desk.tsx:941-947` uses advisory MRTN).
- The fertilize work-order quote with retained/split figures must be published by the server.
- The harvest nutrition attribution must be projected; only generic loss attribution exists today (`crop-desk.tsx:1383-1387`).
