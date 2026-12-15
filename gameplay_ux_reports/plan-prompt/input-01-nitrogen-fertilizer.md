# Nitrogen fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-01-nitrogen-fertilizer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the dashboard reads nitrogen well (per-field N/P/K gauges, a nutrient check with sufficiency words, an N planner with MRTN band, credits, price per lb and a leaching warning) and the `Fertilize a field` action runs with a dry-run preview and receipt, but the rate field has no recommended default or band, the split-pass comparison exists only in the engine, burn and leaching risk are prose rather than bands, there is no N window countdown, and the review step has no nitrogen-specific deal block.

## What the prompt asks for

- Shop, store and apply nitrogen as a real input with a real price and real inventory.
- Show the field's nitrogen need from soil and crop stage, and let the player choose rate, timing and method.
- Reward good use: right rate in the right window, split across passes, retained by the crop.
- Punish bad use visibly: over-application burns and leaches, late application wastes money, and the harvest report shows the difference.
- Connect every application to a harvest outcome, not just a soil number.
- Guided Farm: a `Nitrogen` card in Shop > Inputs, a `Nutrient check` chip on the crop card, a `Sidedress N` suggestion with days left, an application card in the plan queue and a harvest `Nutrition` line.
- Manual: `More tools` -> `Nutrients` -> `Buy fertilizer` / `Apply fertilizer`, a schema form with field, product, rate, method and timing, and a soil panel with available N.
- AI cockpit: a `Nutrition` timeline of each rate, retention estimate, cost and the model's stated reason.
- A bounded rate stepper (whole units, `lb/ac` or `kg/ha` chip, default at the recommended band midpoint) that clamps on blur and explains an out-of-band value.
- Nutrient panel with an N gauge, stage target band and `low / on target / high`; a three-step wizard; a retention preview (`Single pass 55% - Split 71%`) with a leaching bar; an inventory card; history; an empty state.
- Before-commit cost/retention/burn/leaching/days-left, on-apply journal and plan card, after-pass soil delta, harvest attribution, specific warnings, an in-dialog receipt and the full deal before commitment.
- Tutorials, later layers (variable rate, saved two-pass template, `Nutrient steward` badge), specific failures that keep the form, crew/automation, and an engine-reported rate/timing choice in the cockpit.
- Accessibility: unit-following rates, labelled risk bars, keyboard rate input with a reset to band, reduced motion, collapsed history, 360 px stacking, clean axe and a rate field named `Nitrogen rate`.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy N | yes | yes | no | Shop Inputs tab includes `fertilizer` (`shop-dialog.tsx:81-100`); `order-input` summary shows unit price, on-farm stock, cost and cash after (`action-summary.ts:75-195`); deliveries are `pendingInputs` (`protocol.ts:4199-4200`) |
| Apply N | yes | yes | partial | `Fertilize a field` with `product_id` and `rate_lb_ac` (`action-catalog.ts:221-229`); engine requires the product in inventory, defaults acres to the whole field, and prices staged passes (`field-work.ts:588-602`) |
| Need from soil and stage | partial | partial | no | Nutrient check per field (`crop-desk.tsx:851-967`), N planner (`crop-desk.tsx:1246-1375`), sufficiency views (`input-plan.ts:426-523`, `565-653`); no stage-target band and no days-left countdown |
| Rate choice with recommended band | partial | partial | no | `rate_lb_ac` is a bare number, min 0, unit `lb/ac` (`action-fields.ts:566-573`); no recommended midpoint, no clamp reason, no band reset |
| Method and timing | partial | partial | no | `growthStageAtApplication` is a free-text field and `incorporation_planned` a checkbox (`action-fields.ts:568-572`); split stages are `pre_plant` / `side_dress` / `top_dress` (`foundation-seams.ts:26-34`), not offered as options |
| Split vs single retention | no | no | no | Engine computes 0.67 single, 0.75 same-stage, 1.0 genuine split (`nutrient-timing.ts:238-267`); the UI says split staging is decided in the work order (`input-plan.ts:558-564`) and prints nothing |
| Burn risk | partial | partial | no | A lesson line warns "over-applying can run off" (`action-fields.ts:1118-1121`); burn is a kernel factor (`crop-nutrients.ts:276-308`); no band in the dialog |
| Leaching risk | partial | partial | no | Daily flux line turns warning-coloured when leaching > 0 (`crop-desk.tsx:1341-1354`); no forecast-driven risk before the pass |
| N window | no | no | no | Top-dress cutoffs exist per crop (`nutrient-timing.ts:269-279`); no window date or countdown is shown anywhere |
| Harvest outcome | partial | partial | no | Season recap nutrition row (soil N, credit, uptake; "yield response and retention are not published per field") (`season-recap.ts:423-464`); field performance attribution card (`crop-desk.tsx:1377-1399`) |
| Warnings before commit | partial | partial | no | Generic input hints and server field errors (`action-dialog.tsx:169-180`, `1074-1087`); no rate-vs-target or rain warning |
| In-dialog receipt | partial | partial | no | Generic receipt with money lines and a `fertilize` flavor sentence (`action-dialog.tsx:870-981`); no rate, retained N, inventory left or scheduled day |
| The deal before commitment | partial | partial | no | `The deal` block lists only the selected target for fertilize (`action-summary.ts:445-488`); product price/stock appear in the picker detail (`action-catalog.ts:1736-1760`, `1900-1917`) |
| Inventory and cash move once | yes | yes | no | One dispatch per confirm; the preview runs on a copy (`action-dialog.tsx:367-376`); engine validates inventory and cash (`field-work.ts:600-602`) |
| Empty-inventory recovery keeps the form | partial | partial | no | Server error is shown on the field (`action-dialog.tsx:520-535`, `767-787`); no inline shortfall and no `Buy 500 lb` shortcut |
| Untested field shows `N not tested` | partial | partial | no | Fields without `nutrientAdvice` are simply skipped (`input-plan.ts:430-433`), and gauges omit undefined values (`crop-desk.tsx:818-838`); no word, no soil-test offer on the gauge |
| Units consistent | partial | partial | no | Rate `lb/ac` (`action-fields.ts:567`) and MRTN `lb N/ac` (`crop-desk.tsx:1326-1331`) beside `Soil pool kg/ha` (`crop-desk.tsx:1321-1325`) in the same card |
| 360 px and axe | partial | partial | no | Dialog is `w-full` with a `sm:max-w-2xl` cap (`action-dialog.tsx:258-266`), but the crop inputs grid is `sm:grid-cols-2 xl:grid-cols-3` (`crop-desk.tsx:808`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- **The rate has no band and no default.** `rate_lb_ac` renders as `Number · 0 or more · lb/ac` (`action-inputs.ts:32-47`; `action-fields.ts:567`); the MRTN band is computed in the same session (`input-plan.ts:540-545`, `646-649`) but never becomes the field's suggestion.
- **Split retention is engine knowledge with no surface.** `splitNitrogenEfficacy` returns 0.67 / 0.75 / 1.0 with warnings (`nutrient-timing.ts:244-267`), and the work-order preview reports the split discount, but the wizard offers no single-vs-split comparison.
- **No N window.** The engine has per-crop top-dress cutoffs (`nutrient-timing.ts:269-279`), yet no screen prints a close date or days left; the prompt's `Sidedress N` suggestion does not exist in `suggestions.ts:100-451`.
- **No burn band.** Burn is applied in the kernel (`crop-nutrients.ts:276-308`) and the per-cell thresholds are already on the wire (`protocol.ts:3792-3793`), but the dialog shows no `1.4x the crop target - burn risk` band.
- **Leaching is a past-tense number, not a forecast.** The planner reads yesterday's flux (`input-plan.ts:597-601`; `crop-desk.tsx:1341-1354`); nothing pairs a rate with coming rain before the pass.
- **Mixed units in one card.** `lb/ac` for soil N and MRTN beside `kg/ha` for the pool (`crop-desk.tsx:920-929`, `1321-1331`) forces a student to convert in their head.
- **Untested is invisible, not stated.** An untested field shows no N gauge at all (`crop-desk.tsx:818-838`) rather than `N not tested` plus a soil-test button (`action-catalog.ts:322-330`).
- **No N-specific review.** For `fertilize`, `actionSummaryLines` returns only the selected target (`action-summary.ts:456-488`); soil N now, retained estimate, risk bands, cost and cash after are not assembled in one block.
- **The receipt is generic.** `ReceiptStage` prints money lines from details keys and a flavor line (`action-dialog.tsx:902-934`, `875`), not the applied rate, retained N, inventory left or scheduled day.
- **Empty inventory costs a round trip.** There is no inline stock check for fertilize in `choiceIssues` (`action-catalog.ts:2523-2604`), so the shortfall arrives from the server after Review.
- **No method honesty.** The method picker is not present at all; `broadcast / incorporated / split` (`action-fields.ts` has only `incorporation_planned`) exist as engine behaviour, so the player cannot see that unincorporated surface urea loses efficacy or that a lone early pass leaches (`field-work.ts:592-593`).
- **AI cockpit can't show a reason.** Trace rows carry tool names and error codes (`decision-trace.ts:173-248`), and the timeline is log text (`AIScreen.tsx:235-289`); no rate, retention or reason per decision.

## Proposed UX

- **`Nitrogen` card per field (Crop desk, above the planner):** an N gauge with value, target band and the word `low` / `on target` / `high`; a recommendation chip `MRTN 140-170 · apply 155 lb/ac` with `$0.55/lb · ≈$85/ac (estimate)`; credits as chips (`residue 12 · legume 8 · OM 20`); `Window closes day 142 (12 days)` when a stage cutoff applies; and one primary `Plan an N pass`.
- **Rate & timing step:** a bounded stepper in whole `lb/ac` (or `kg/ha` by setting), defaulted at the band midpoint, with `Reset to recommended`; the band drawn under the input; a clamp message that explains the band instead of silently accepting.
- **Method cards (three, one-line each):** `Broadcast` (fast, needs rain or incorporation), `Incorporated` (less volatilization, needs a machine), `Split pass` (two dates, higher retention). Unavailable methods stay listed with the reason and the next usable option.
- **Retention preview:** `Single pass 67% retained · Split pass 100% retained` from the engine's split efficacy, plus a leaching bar with `Low` / `Medium` / `High` words, driven by soil texture and coming rainfall.
- **Review block:** soil N now, rate, retained estimate, burn band, leaching band, cost, inventory after and cash after in one table; every projected number labelled `estimate until the post-pass soil test`.
- **Warnings:** `Rate is 1.4x the crop target - burn risk`, `N window closes in 3 days`, `Heavy rain in 2 days - leaching risk high`.
- **Receipt:** field, product, rate, retained estimate, cost, inventory left, scheduled day, and `Apply another pass` beside `Done`.
- **Shop row:** `Nitrogen · 24-0-0 · $0.55/lb · 500 lb on farm` with `Buy` and a quantity stepper, so shopping is a shelf, not a search.
- **Empty states:** `No nitrogen in the shed` with `Buy` on the field card; `N not tested` with `Soil test this field` on an untested field.
- **Harvest line:** `Nutrition · N: 42% uptake (limiting) · 160 lb N available through the season` in the season report, with `Yield response not published per field` kept honest (`season-recap.ts:460-462`).
- **AI cockpit:** a `Nutrition` group in the decision trace with each fertilize call, field, rate and timing, the retention the model could see, and the cost, with a `why` column when a reason is recorded.

## Data and server needs

- Project the catalog N reference (`nitrogen_reference_lb_ac`, already returned by `get_nutrient_status`, `observability.ts:2592-2593`) and the MRTN band into the field slice the wizard reads, so `suggestedValues` can fill the rate (`action-catalog.ts:2636`).
- Publish a stage target band and a window close day per field (from `nutrient-timing.ts:269-279`), or a `daysLeft` the UI can count down.
- Publish split efficacy (single vs split) and a leaching/burn risk band from `splitNitrogenEfficacy` (`nutrient-timing.ts:244-267`) and `burnFactorsForSoil` (`crop-nutrients.ts:276-308`) in the fertilize preview.
- Add `acres` (the engine accepts it and defaults to the field, `field-work.ts:593`) and a real `growth_stage_at_application` option list (`pre_plant`, `side_dress`, `top_dress`) to the form (`action-fields.ts:566-573`).
- Annotate `product_id` options with actual shed inventory lots, not only catalog `stockQuantity` (`action-catalog.ts:1736-1760`).
- Provide `N not tested` as an explicit observation state rather than an absent row (`input-plan.ts:430-433`).
- Publish harvest N removal and the season N balance per field if the harvest line is to attribute yield (`season-recap.ts:423-464`; `harvest-attribution.ts`).
- Add a nitrogen summary to the deal block keyed by `action.id === 'fertilize'` (`action-summary.ts:470-487`) and the receipt details keys the receipt can itemize (`action-dialog.tsx:902-934`).

## Accessibility

- The rate keeps its unit chip (`lb/ac` / `kg/ha`) and a spoken label `Nitrogen rate` matching the visible label; the band is text, not only a shaded track.
- Risk bars carry words (`Low`, `Medium`, `High`) and are announced by the word, not colour.
- The rate input is keyboard-friendly with step buttons and `Reset to recommended`; the wizard traps focus and returns it to the field card.
- Reduced motion: the gauge and retention bar snap to final values; no meaning depends on the animation.
- History collapses to a per-season summary; long product lists stay searchable (`action-inputs.tsx:249-280`).
- At 360 px the nutrient panel, the three steps and the retention preview stack in one column without horizontal overflow; steppers keep 44 px targets.
- Axe clean with the wizard open; the burn and leaching bars expose their values as text.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop needs nitrogen and that a soil test reports available N; the glossary defines N and the oxide basis (`glossary.ts:730-733`, `762-766`).
- **Likely misconception:** more nitrogen is always more yield. The preview must show burn above the crop target and leaching below it, and credit retained N - not applied N - to the soil.
- **First success:** apply one pass at the recommended rate and see `retained 67%` credited, not the full rate.
- **Teaching order:** read the nutrient panel, choose a rate inside the band, apply one pass, compare split vs single retention, read the harvest nutrition line.
- **Safe practice:** a low-stakes field early in the season where an over-application warns before it burns.

## Usability risks

- **Applying outside the N window** - prevention: the suggestion shows days left and the wizard shows the close date; recovery: the refusal names the closed window and offers the next open field or crop.
- **Losing a filled form when inventory is empty** - prevention: the shortfall is checked inline before Review; recovery: `Buy 500 lb` keeps every rate and field value.
- **Trusting the retention preview as exact** - prevention: it is labelled an estimate with split and single values side by side; recovery: the harvest line reconciles what the season delivered.
- **A missing soil N reading read as zero** - prevention: `N not tested` plus `Soil test`, never a numeric default; recovery: the gauge fills with a sourced value after the test.
- **The method picker defaulting to a method that cannot run today** - prevention: unavailable methods stay listed with the reason and the default skips them; recovery: the dialog offers the next usable method or the machine to book.
- **A rate typed in the wrong unit** - prevention: the unit chip sits on the input and the band is shown in the same unit; recovery: the clamp message states the accepted range and offers the reset.

## Emotional experience and pacing

- **Before:** worry at a pale, knee-high crop.
- **During:** analysis and intent - rate, timing, method, weather.
- **After:** either the rows go dark green or the report explains why the response was small; both are informative.
- **Peak and ending:** the harvest nutrition line is the ending; the green-up is the pleasant middle, not the proof.

## Juice and feedback moments

- **Application queued** (level 1): the plan card appears with the scheduled day and inventory drops; reduced motion: instant card; sound: none.
- **Crop greens up after the pass** (level 3, milestone): the field tile deepens over a few days; reduced motion: a stage chip change instead of colour; sound: none.
- **Rate out of band** (level 1): the warning bar names `1.4x the crop target - burn risk`; reduced motion: same; sound: none.

## Open questions

- Should the player see a single N number or a range with the weather-driven uncertainty?
- Does the split-pass comparison teach retention better as a bar or as dollars?
- At harvest, how strongly should the report attribute yield to nitrogen without overclaiming?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy nitrogen, apply it, and explain why the rate and timing they chose were good or bad.
- [ ] The preview shows both retention and leaching risk before the pass is queued.
- [ ] A split application visibly retains more than one large pass in the preview.
- [ ] Over-application and out-of-window attempts are warned or refused with a specific reason.
- [ ] The harvest report connects the season's nitrogen to a yield outcome, or says the response is not published.
- [ ] Inventory and cash move exactly once per purchase or application.
- [ ] No rejected action consumes inventory or cash.
- [ ] No raw tool name, JSON or product id appears on the nitrogen surface; products and fields are picked by name with their context.
- [ ] The rate is bounded, unit-labelled and defaulted to the recommended band, and an out-of-band value is explained rather than silently accepted.
- [ ] The review step shows soil N now, retained estimate, risk bands, cost and cash after together, and the application ends in a receipt.
- [ ] An untested field shows `N not tested`, not a numeric default; a test names that behaviour.
- [ ] At 360 px the wizard has no horizontal overflow and axe reports no serious/critical violations with it open.

## Core dependencies (out of scope)

- The uptake curve, retention model, burn and leaching penalties, yield response and expiry rules are engine-owned (`crop-nutrients.ts:192-308`; `nutrient-timing.ts:244-279`).
- A published maximum application rate does not exist in the core yet; until it does, the UI can warn, not promise a hard limit.
- Reference crop nitrogen needs and removal rates come from the catalog (`observability.ts:2588-2593`).
- Whether N windows are stage cutoffs or calendar windows, and how split passes are staged in a work order, are engine rules (`nutrient-timing.ts:269-279`; `field-work.ts:588-602`).
