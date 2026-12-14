# Lime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-03-lime.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - lime is a real per-ton input with a spreader-gated work order, a pH effect and a pending-incorporation state, and the dashboard shows a pH gauge, but there is no lime card, no rate input in the Guided form, no spreader check, no lag timeline and no pH ceiling.

## What the prompt asks for

- Show field pH against the crop's comfortable band and explain why it matters in plain language.
- Let the player buy lime in tons, line up the lime-capable spreader, and apply at a chosen rate.
- Make the lag honest: pH moves over time, not on the day of spreading, and the card says when movement begins.
- Cap the benefit: more lime is not better; the pH ceiling is shown and respected.
- Show the payoff: better pH -> better nutrient availability -> better yield and quality.
- Guided Farm: a `Soil pH` card in the field drawer, a `Lime recommended` suggestion, a spreader-requirement chip and a lime application card in the plan queue.
- Manual: More tools -> Nutrients -> `Apply lime`, a spreader kit check and a ton inventory panel.
- AI cockpit: a soil timeline with pH, lime applications and the model's reason.
- Core loop: notice a low pH -> read tons/acre, price, ceiling and lag -> check the spreader -> apply and confirm -> see `Lime working` -> watch pH rise later and the nutrient panel improve.
- Actions: buy lime, check spreader, apply lime, view pH trend, adjust rate (capped at the ceiling), cancel a queued load.
- Screens: pH gauge with the crop band, lime card, lag timeline, spreader chip, history and empty state.
- Feedback: tons, cost, expected pH change, lag and spreader status before commitment; inventory and cash down once; `Lime working - pH movement begins Day N` while waiting; warnings above the ceiling, for a missing spreader and for a load that cannot move before harvest.
- Progression: unlock with a low-pH soil test, three tutorials, then zone lime, a two-season plan and a soil-steward badge.
- Failure: no spreader, no lime, rate above the ceiling, hopper capacity exceeded - each with a next step and no side effects.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy lime in tons | partial | partial | no | `lime` is $35/t (`soil_amendment.json:6-16`); the shop shows name and category only, no price, unit or stock (`shop-dialog.tsx:53-73`); inventory is projected with unit and value (`observation.ts:1082-1117`) |
| pH gauge with the crop band | partial | partial | no | `phStatus` renders a pH gauge and target only when the field reports one (`input-plan.ts:263-345`, `crop-desk.tsx:387-400`); field status publishes `soil.ph` and `limeStatus` but no crop band (`observability.ts:590-655`) |
| Apply at a chosen rate | no | partial | no | `apply_lime` takes `tonsPerAcre` (0-10), product, spreader and incorporation (`field-work.ts:607-655`); the Guided `lime` action exposes only the field target, the rate sits behind Expert JSON (`action-catalog.ts:171-179`, `action-dialog.tsx:200-210`) |
| Spreader requirement checked first | no | partial | no | `createLimeWorkOrder` refuses with `LIME_SPREADER_REQUIRED` and `enablingTool: buy_machine/configure_machine` (`registry-work-order-lime.ts:117-149`); no chip in the UI |
| Hopper loads and tons inventory shown | no | partial | no | hopper loads are computed (`registry-work-order-lime.ts:98-102`) and inventory is checked (`:103-112`); neither is shown before submit |
| Lag and pending incorporation | partial | partial | no | surface lime books 30% and sets `applied_pending_incorporation` (`crop-operations.ts:741-800`); `phStatus` appends `Lime pending incorporation` when the field reports it (`input-plan.ts:303-338`); no timeline or start date |
| pH ceiling respected | no | partial | no | `applyLime` moves pH toward 6.8 with `shift = min(1, t/ac / 2)` (`soil.ts:716-731`); the engine caps the response, but the UI never shows a ceiling or warns about wasted tons |
| Recommendation in tons/acre | no | no | no | `limeRecommendationTonsPerAcre` and per-zone recommendations exist (`soil-variable-rate.ts:153-200`); not projected |
| Payoff on nutrient panel and harvest | partial | partial | no | `phQualityFactor` feeds yield (`soil.ts:733-742`); the nutrient gauge updates from pH, and `limeStatusAtHarvest` is carried (`crop-completion-harvest.ts:1458-1460`), but no harvest line credits lime |
| Lime staleness | no | no | no | `limeStaleStatus` uses a three-season rule (`soil-grading.ts:397-470`); not shown |
| AI soil timeline | no | no | no | the AI cockpit is a log stream (`AIScreen.tsx:160-213`); `apply_lime` calls are grouped only in the RunDetail trace (`decision-trace.ts:64`, `RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The pH gauge has no band. `phStatus` can only show a target if the field payload carries one (`input-plan.ts:277-302`), but field status publishes a bare `soil.ph` (`observability.ts:590-600`), so the gauge is a number on a 0-14 scale with no `low / in band / high` word (`crop-desk.tsx:387-400`).
- The Guided form hides tons/acre, the product and the spreader. Only the field target renders; the rest is Expert JSON (`action-catalog.ts:171-179`, `action-dialog.tsx:200-210`). The player cannot line up a spreader from the UI.
- No spreader chip exists: the `LIME_SPREADER_REQUIRED` refusal with its two enabling tools (`registry-work-order-lime.ts:133-149`) arrives only after submit, and the lime-capable spreader is just another machine in the Equipment desk.
- The lag is half-taught: pending incorporation is a status string in the pH section (`input-plan.ts:303-338`), with no `spread -> first movement -> settled` timeline, no dates and no `starts moving after N days` before the load is committed.
- The ceiling is invisible: the engine caps the pH response at 6.8 (`soil.ts:716-731`) but the rate input is a free 0-10 number with no ceiling marker and no `extra lime is wasted` explanation.
- No recommendation: `limeRecommendationTonsPerAcre` (`soil-variable-rate.ts:153-165`) is never projected, so there is no `Lime recommended` suggestion (`suggestions.ts`) and no tons-per-acre default.
- No price or stock in the shop (`shop-dialog.tsx:53-73`), and `Order` opens a form with no quantity field while a zero quantity is rejected (`input-market.ts:616-622`).
- No lime inventory card and no history: the Crop inputs card shows amendments and seed lots but not lime tons or past loads (`crop-desk.tsx:262-567`).
- No harvest credit: `limeStatusAtHarvest` is stored (`crop-completion-harvest.ts:1458-1460`) but the report and season recap never mention pH or lime (`season-recap.ts:295-303`).
- The handbook has no `lime`, `pH band` or `incorporation` entry (`glossary.ts` term list), and `language.ts` has no lime refusal copy (`language.ts:3-30`).

## Proposed UX

- **Field drawer > Soil pH card:** the pH number and word, the crop's comfortable band drawn behind it, `Target 6.0-6.8`, and one sentence (`Below the band: phosphorus and potassium tie up and lime-loving crops yield less`). A `Lime` button opens the lime sheet.
- **Lime sheet:** `Recommended 2.1 t/ac` (with the recommendation source), `Price $35/t`, `pH ceiling 7.0`, `pH starts moving after N days`, `Spread by Day 40 to affect this crop`, a tons input capped at the ceiling, and `Total 2.1 t/ac x 80 ac = 168 t = $5,880`.
- **Spreader chip:** `Lime spreader: available` or `not available` with `Hire contractor` and `Buy spreader` links that keep the load ready, not a dead refusal.
- **Lag timeline:** a three-stop strip `Spread Day 12 -> first movement Day 40 -> settled Day 92`, readable as plain text and dates, shown before confirm and kept on the field card while the lime is working.
- **Pending-incorporation card:** `Lime applied - waiting for a tillage pass` with `Schedule tillage` and the reminder that only 30% of the pH credit is booked.
- **Plan-queue card:** `Lime · Field 4 · 2.1 t/ac · 2 hopper loads · Day 12`, with `Cancel` while queued.
- **Field delta after settling:** `pH 5.6 -> 6.3 · phosphorus availability up · yield factor 0.88 -> 1.00`, all labelled engine values.
- **History:** loads by field and season with tons, cost and the pH result.
- **Empty state:** `No lime in the shed` with `Buy lime`.
- **Manual:** keep the full form; add a read-only pH band, ceiling and spreader panel above it so the rate field has context.
- **AI cockpit:** a `Soil` row per field in the run summary listing pH, each lime application and the model's reason, grouped from transcript entries.

## Data and server needs

- Project a pH band per crop (or the `phQualityFactor` curve) and the lime recommendation into `TurnContext`; both are engine functions today (`soil.ts:733-742`, `soil-variable-rate.ts:153-165`).
- Expose `lime.status`, applied day and year, `spreaderId`, plus `daysUntilMovement` and `settledDay` from the lime lifecycle (`crop-operations.ts:741-800`, `foundation-seams.ts:213-220`).
- Include lime price, unit and stock in the product projection (`observation.ts:1168-1177`, `soil_amendment.json:6-16`).
- Return hopper loads, total tons, cost and the ceiling-capped rate in the `apply_lime` preview; `field_work` accepts `dry_run` (`input-schema-fallbacks.ts:333-345`, `registry-work-order-lime.ts:98-102`).
- Add the lime-capable spreader id and kit status to the machine projection used by the sheet (`registry-work-order-lime.ts:117-149`).
- Carry the pH change into the harvest report and season recap (`crop-completion-harvest.ts:1458-1460`, `season-recap.ts:295-303`).
- Add catalog actions `buy-lime` and `apply-lime` with `tonsPerAcre` and `spreaderId` as visible inputs (`action-catalog.ts:171-179`).

## Accessibility

- pH carries a number and a word; the band is a labelled shape, not colour alone.
- Tons show `t/ac` or `t/ha` per the unit setting, always with the unit; totals show tons and dollars.
- The lag timeline is plain text with dates as well as a strip.
- The sheet is keyboard-complete, the rate input has step buttons and a `Use recommended` link, and focus returns to the field card.
- Reduced motion removes the gauge sweep and shows the final value.

## Player mental model and learnability

- **Prerequisites:** the student knows pH exists, that a crop has a comfortable band, and that fertilizer works better when pH is right.
- **Likely misconception:** spread lime and pH rises today. The lag timeline must be visible before the load is committed, with the `starts moving after N days` date.
- **First success:** line up the lime spreader, apply a recommended load and watch the pH gauge move after the lag.
- **Teaching order:** read the pH band -> check the spreader -> apply within the ceiling -> wait out the lag -> compare the nutrient panel.
- **Safe practice:** a field with no crop at risk this season, so the lag can be observed without a harvest stake.

## Usability risks

- **Queuing a load with no spreader** - prevention: the spreader chip is checked before the wizard can queue; recovery: `Hire contractor` or `Buy spreader` keeps the load ready.
- **Overshooting the pH ceiling** - prevention: the rate input caps at the ceiling and explains the wasted tons; recovery: the review shows the capped rate before confirmation.
- **Trust risk: expecting a harvest credit too soon** - prevention: the field says `Lime working - pH movement begins Day N`; recovery: the lag timeline shows spread, first movement and settled dates.

## Emotional experience and pacing

- **Before:** a sour field and a nagging sense that inputs are not paying off.
- **During:** patient planning - tons, spreader, cost, the wait.
- **After:** delayed gratification when next season's nutrient panel finally improves.
- **Peak and ending:** the pH gauge crossing into band is the peak; the harvest report crediting the change is the ending. Remove the feeling that lime is a purchase with no visible return.

## Juice and feedback moments

- **Lime load queued** (level 1): the plan-queue card appears with tons and cost, and the pH status reads `Lime working`; reduced motion: instant card; sound: none.
- **pH gauge enters band** (level 3, milestone): the gauge settles into the highlighted band after the lag; reduced motion: final value with the word `in band`; sound: none.
- **Spreader missing** (level 1, decision surface): the chip is flagged with the two fix links; reduced motion: same; sound: none.

## Open questions

- Is the lag best taught by a countdown, a date, or a before/after nutrient panel?
- Should lime be purchasable in tons only, or also in acres covered, which students may find more intuitive?
- How do we show a rate capped at the ceiling without making the player feel scolded?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why lime is applied now but helps later.
- [ ] The pH band, recommendation, ceiling and lag are visible before the load is committed.
- [ ] A missing spreader is caught before the application is queued.
- [ ] Over-application past the ceiling is capped or warned with a reason.
- [ ] pH visibly moves after the lag and the nutrient panel reflects it.
- [ ] Cash and ton inventory move exactly once, and rejections leave the form and inventory intact.

## Core dependencies (out of scope)

- The pH response curve, lag length, pH ceiling, `phQualityFactor` and ton conversion are engine-owned (`soil.ts:716-742`, `crop-operations.ts:741-800`).
- Spreader capability and hopper capacity are equipment rules owned by the machinery seam (`registry-work-order-lime.ts:117-149`).
- Whether lime can be applied in any season or only in a window is an engine rule.
- A calibrated P/K/lime price-ratio recommendation is not modelled yet (`nutrient-recommendations.ts:416-460`); the UI can only show soil-test values and the build-to-sufficiency curve.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - amendment profile drawer/picker
- **Still open** (this report's own Gaps):
  - The pH gauge has no band. `phStatus` can only show a target if the field payload carries one (`input-plan.ts:277-302`), but field status publishes a bare `soil.ph` (`observability.ts:590-600`), so the gauge is a number on a 0-14 scale with no `low / in band / high` word (`crop-desk.tsx:387-400`). - still open
  - The Guided form hides tons/acre, the product and the spreader. Only the field target renders; the rest is Expert JSON (`action-catalog.ts:171-179`, `action-dialog.tsx:200-210`). The player cannot line up a spreader from the UI. - still open
  - No spreader chip exists: the `LIME_SPREADER_REQUIRED` refusal with its two enabling tools (`registry-work-order-lime.ts:133-149`) arrives only after submit, and the lime-capable spreader is just another machine in the Equipment desk. - still open
  - The lag is half-taught: pending incorporation is a status string in the pH section (`input-plan.ts:303-338`), with no `spread -> first movement -> settled` timeline, no dates and no `starts moving after N days` before the load is committed. - still open
  - The ceiling is invisible: the engine caps the pH response at 6.8 (`soil.ts:716-731`) but the rate input is a free 0-10 number with no ceiling marker and no `extra lime is wasted` explanation. - still open
  - No recommendation: `limeRecommendationTonsPerAcre` (`soil-variable-rate.ts:153-165`) is never projected, so there is no `Lime recommended` suggestion (`suggestions.ts`) and no tons-per-acre default. - still open
  - No price or stock in the shop (`shop-dialog.tsx:53-73`), and `Order` opens a form with no quantity field while a zero quantity is rejected (`input-market.ts:616-622`). - still open
  - No lime inventory card and no history: the Crop inputs card shows amendments and seed lots but not lime tons or past loads (`crop-desk.tsx:262-567`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - No harvest credit: `limeStatusAtHarvest` is stored (`crop-completion-harvest.ts:1458-1460`) but the report and season recap never mention pH or lime (`season-recap.ts:295-303`). - still open
  - The handbook has no `lime`, `pH band` or `incorporation` entry (`glossary.ts` term list), and `language.ts` has no lime refusal copy (`language.ts:3-30`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
