# Broiler batch - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-02-broiler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk shows a broiler herd's head, health and average weight and the catalog exposes care and sale verbs, but there is no batch strip, phase stepper, growth curve, FCR readout or market-weight sale view, and no surface enforces the "value is realized at sale" rule.

## What the prompt asks for

- A batch that reads as one living unit: day of grow-out, average weight, phase, feed conversion, mortality and health in one strip.
- Phase feeding taught as a concept: starter/grower/finisher matched to age, with a 7-day transition penalty previewed on a mid-phase switch.
- Brooder warmth, bedding, water and ventilation with visible consequences for neglect.
- A hard UI rule: the batch is `live_sale_only`; no rising daily asset value, and any "worth today" figure is labelled an estimate.
- A growth view: weight curve, the batch dot, a ~3.5 kg target band and a "days to target" estimate.
- Health: disease cards, withdrawal countdown, treatment log.
- A sale view with a "value is realized at sale" explainer, a grade quote table and a sell-now-versus-wait comparison of feed cost per day against gain per day.
- An empty-state card that states per-chick cost and the nine-week timeline, and a two-click restart after sale.
- Pre-harm warnings (heat, cold brooder, empty water, wrong phase, withdrawal, past nine weeks), persistent depopulation card, and rejections that never destroy the batch.
- Chores as work orders with crew coverage, automation cards that say what they cover, and AI cockpit phase/sale reasoning.
- Keyboard path, phase names in text, units on weight and FCR, growth-chart text summary and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch strip: day, weight, phase, FCR, mortality | partial | partial | no | Herd card `animals-desk.tsx:937-994`; weight only in the Production card `695-699` via `herd-plan.ts:332-341`; no FCR or mortality in `HerdChoice` (`entity-choices.ts:83-95`) |
| Brooder warmth, bedding, pen move | partial | partial | partial | `husbandry-bedding` `action-catalog.ts:383-392`; microclimate inputs documented in `livestock.ts:92` but no guided verb |
| Phase stepper and wrong-phase warning | no | no | no | Phase helpers exist only in the engine (`livestock-ration.ts:120-143`); nothing renders a phase |
| Water refill and gap penalty | partial | partial | partial | `action-catalog.ts:224-233`; no intake or FCR consequence shown |
| Treat/vet with withdrawal block | partial | partial | partial | `action-catalog.ts:234-243`; sale block `herd-plan.ts:625-651`; `animals-desk.tsx:299-313` |
| Sell batch at graded weight | partial | partial | partial | Generic sell `action-catalog.ts:282-291`; grade engine `livestock-processing.ts:893-934`; no grade/price preview |
| Manure visible and usable | partial | partial | no | `manure-desk.tsx:187-469` |
| "Value is realized at sale" / live_sale_only | no | no | no | The enterprise unit `live_sale_only` exists (`livestock-depth.ts:416,460`) but is not surfaced |
| Growth curve with target band | no | no | no | `avgWeightKg` is one number; no curve or target in the UI |
| Empty state with cost and timeline, restart | partial | no | no | The herd board only says "No herds on the farm yet." (`animals-desk.tsx:935`) |
| Pre-harm warnings and persistent depopulation card | partial | partial | no | `suggestions.ts:222-258`; `farm-board.tsx:101-116`; journal alerts `journal-panel.tsx:55-60` |
| Chores, crew coverage, automation coverage | partial | partial | no | `workforce-panel.tsx:36-147`; no automation assets in `TurnContext` |
| AI phase and sale reasoning | no | partial | partial | Domain groups and tool names only `decision-trace.ts:25-41`; `AIScreen.tsx:808-830` |
| Tutorial: place -> warm brooder -> sell at weight | partial | no | no | `tutorial.ts:70-107` has only "Tend an animal" |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- No batch view: `poultryBatches` (`PoultryBatchView`, `observe.ts:1234-1251`, kind `broilers`, phase `rearing`/`finish`) is in the observation but `HerdDetailView` (`observe.ts:1367-1382`) and the Herd page (`animals-desk.tsx:552-756`) never read it.
- No phase surface: `broilerPhaseForAge`, `broilerPhaseReadout` and `cattlePhaseGainFactor` (`livestock-ration.ts:120-162`) are engine-only; the ration form shows raw fields from `manage_livestock` (`livestock.ts:92`).
- No growth curve or target: `weightAtAgeKg` and `SPECIES_GROWTH_CURVES` (`livestock-growth.ts:28-83,153`) never reach the client; only `avgWeightKg` is printed.
- No FCR readout: FCR exists at grading (`livestock-processing.ts:897`) and in calibrated baselines (`calibrated-livestock.ts:150-159`) but is not observed.
- No live_sale_only rule in the UI: nothing on the herd card distinguishes a growing batch from a cash asset, and NAV/cash are the only value numbers on screen (`view-model.ts:284-291`).
- No market-ready state: `cullClassForHerd` yields `ready`/`not_ready` from the market weight (`livestock-cohorts.ts:1495-1515`) and `nutrition.readyForMarket` exists in the projection (`observe-alerts.ts:3670-3675`), but neither is shown.
- The empty herd board has no brooder empty state, cost or restart path (`animals-desk.tsx:934-935`).
- Brooder assessment (`livestock-husbandry.ts:454-467`) and `perform_species_chore` chores `check_brooder`, `manage_litter`, `mortality_pickup` (`species-husbandry.ts:43-52`) have no guided entries in `action-catalog.ts`.
- The AI cockpit shows tool names and error codes only (`TranscriptEntryView`, `protocol.ts:270-277`); no batch phase, sale decision or grade outcome.

## Proposed UX

- **Batch card (farm board and herd board):** "Broilers · day 34 of 63 · 1.8 kg average · Grower · FCR 1.72 · 12 lost", with a heat/cold/water alert line and a phase chip whose text is the phase name.
- **Batch header:** chicks remaining, day N of ~63, average kg, phase chip with age boundary, FCR, mortality, health meter, and a `Live sale only` chip that opens a one-paragraph explainer.
- **Home:** brooder card (warmth gauge in °C with a cold/ok/warm band and the recommended band, bedding condition, capacity bar, stocking density, ventilation note) and a pen card with a Move birds action.
- **Feed:** a three-step stepper Starter (<= 21 d) -> Grower (<= 42 d) -> Finisher with the active step filled, daily kg and water demand, and a warning when the fed ration is not the age-appropriate phase; switching mid-phase opens a dialog that states the 7-day transition penalty before confirm.
- **Growth:** a weight curve with the batch dot, a shaded ~3.5 kg target band, "days to target" labelled estimate, and a text summary line.
- **Health:** disease cards, withdrawal countdown with the treatment name, treatment log, and a vet action.
- **Sell:** a "Value is realized at sale" explainer, a grade quote table (A/B/C/processing with live weight, price per lb and the factors that move grade), and a compare card "Sell now vs hold one week" showing feed cost per day against expected gain per day. No control may override grade or price.
- **After sale:** a settlement ticket (carcass weight, grade, price per lb, net) and an empty brooder card: "No batch in the brooder. Placing a batch costs X¢/chick and takes about nine weeks to market." with "Place a batch" as the primary two-click restart.
- **Flow step by step:** notice the batch card -> open the batch -> adjust the brooder/ration with the phase stepper -> watch the growth dot at week boundaries -> at market weight open Sell -> review the estimate and the now-vs-wait compare -> confirm -> read the settlement ticket -> restart from the empty card.

## Data and server needs

- Type `TurnContext.herds` (`protocol.ts:1200`) and extend `HerdDetailView` (`observe.ts:1367-1382`) with `poultryBatches`, `avgWeightKg`, `daysSinceBirth`, `nutrition.readyForMarket`, `welfare` and `withdrawalClocks`.
- Expose a batch projection with phase, age, market weight target, days to target, FCR and mortality (engine-owned values; the UI must not recompute phase boundaries).
- Surface the grade quote before sale: `meatChickenGrade` inputs (`livestock-processing.ts:893-934`) and `get_cull_quote` (`quotes.ts:427`) as a read-only estimate with an explicit "estimate until settlement" label.
- Add the pen/brooder facility state (capacity, bedding, brooder temperature) to the herd view; `capacityHead` already exists on `HerdObservation` (`observe.ts:1339-1341`).
- Provide saleable broiler lots in `desks.sales.saleableLots` (`desk-views.ts:21-25`) so the settlement can be inspected.
- Add a `GET /api/sessions/:sessionId/herds/:herdId` route or embed a herd detail map in `SessionDetail` (`protocol.ts:1250-1254`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) with placement cost, feed per day, projected finish date and grade band for broiler calls.
- Write results into `SessionDetail.inbox` instead of relying on the localStorage journal (`language.ts:78-152`).
- Keep `redactSeeds` (`observation.ts:1028`): weight, grade, mortality and withdrawal fields are not seed keys.

## Accessibility

- Keyboard path: herd card -> batch tabs -> action dialog; the tablist pattern already supports arrows/Home/End (`animals-desk.tsx:608-626`) and `ActionDialog` traps focus (`action-dialog.tsx:64`).
- Phase and grade use text + icon, never color alone; "Grower" is always spelled out.
- Weight and FCR use tabular figures with units: "1.8 kg", "FCR 1.72 kg feed/kg gain".
- The growth chart has a text summary ("day 45: 2.4 kg, on track for day 63") and a data-table toggle.
- Reduced motion disables the weight ticker; mortality events never flash.
- Plain-language phase boundaries and withdrawal copy, with glossary chips (`glossary.ts:149-158`).

## Player mental model and learnability

- **Prerequisites:** a batch has a head count, an age and a weight, and animals are sold rather than continuously cashed out.
- **Likely misconception:** the batch is worth more every day it grows. The header must show weight and feed cost without a rising "worth today" figure, and the `Live sale only` chip must explain it.
- **First success:** place one small batch, keep the brooder warm for a week, and watch average weight climb along the curve.
- **Teaching order:** placing and brooder care, phase feeding, health and withdrawal, then the market-weight sale and restart.
- **Safe practice:** the empty-state card states per-chick cost and the nine-week timeline, and a small starter batch is the tutorial.

## Usability risks

- **Switching ration phase late** - prevention: the stepper shows the active phase and its age boundary; recovery: the 7-day transition penalty is previewed and the switch can be deferred.
- **Selling under withdrawal** - prevention: the Sell action stays visible but disabled with days remaining; recovery: the withdrawal card links to the treatment log.
- **Reading the sale quote as a promise** - prevention: the quote is labelled an estimate until the graded settlement posts; recovery: the journal places estimate beside actual.
- **Capacity refusal losing the placement form** - prevention: pen capacity is checked inline from `housingHeadroom` (`entity-choices.ts:178-195`); recovery: every entry is kept and the error names the pen.

## Emotional experience and pacing

- **Before:** ownership and a little anxiety about hundreds of tiny chicks.
- **During:** a steady caretaking rhythm - warmth, water, bedding, weekly weight check-ins.
- **After:** satisfaction at a graded sale, or a sober lesson when heat or disease cut the batch.
- **Peak and ending:** the final weighing and settlement is both peak and ending; the empty brooder with "Place a batch" is the closing beat.

## Juice and feedback moments

- **Phase change** (level 2): the stepper advances and the ration chip swaps while daily kg updates; reduced motion: instant chip swap with the new totals; sound: none.
- **Weight check-in** (level 1): the growth dot nudges along the curve inside the target band; reduced motion: numeric update only; sound: none.
- **Batch sale** (level 3): the payout counts to the exact cents, the grade stamp lands and the cash line posts; reduced motion: final values with a highlight; sound: a soft stamp, opt-in.

## Open questions

- Is a nine-week batch too long for a first livestock lesson, or does the weekly rhythm hold attention?
- Should heat and mortality alerts interrupt the player or wait in the inbox?
- Which mistake ends more first batches - wrong-phase feed or a missed withdrawal - and does the UI rank them the same way?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The UI never shows unrealized daily value for a growing batch as if it were cash or NAV.
- [ ] The active ration phase and its boundaries are visible, with a wrong-phase warning.
- [ ] A mid-cycle ration switch previews the transition penalty.
- [ ] Heat, water and bedding problems surface before the batch is lost.
- [ ] Withdrawal keeps Sell visible but blocked and states the days remaining.
- [ ] The sale quote shows grade, live weight and price per lb, and no control can override them.
- [ ] Batch manure is visible and usable.
- [ ] After sale, the next batch starts from the empty state in two clicks.

## Core dependencies (out of scope)

- Growth curves, FCR, mortality, heat coefficients and exact phase boundaries are engine calibration.
- Carcass grading and live/processing buyer gates are engine/catalog truth; the UI displays settled grade and price.
- HPAI draws and control-zone rules are engine rules surfaced as events.
- Meat-chicken and feed prices are catalog values.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - No batch view: `poultryBatches` (`PoultryBatchView`, `observe.ts:1234-1251`, kind `broilers`, phase `rearing`/`finish`) is in the observation but `HerdDetailView` (`observe.ts:1367-1382`) and the Herd page (`animals-desk.tsx:552-756`) never read it. - _likely addressed - verify_ (wave: "complete herd projection")
  - No phase surface: `broilerPhaseForAge`, `broilerPhaseReadout` and `cattlePhaseGainFactor` (`livestock-ration.ts:120-162`) are engine-only; the ration form shows raw fields from `manage_livestock` (`livestock.ts:92`). - still open
  - No growth curve or target: `weightAtAgeKg` and `SPECIES_GROWTH_CURVES` (`livestock-growth.ts:28-83,153`) never reach the client; only `avgWeightKg` is printed. - still open
  - No FCR readout: FCR exists at grading (`livestock-processing.ts:897`) and in calibrated baselines (`calibrated-livestock.ts:150-159`) but is not observed. - still open
  - No live_sale_only rule in the UI: nothing on the herd card distinguishes a growing batch from a cash asset, and NAV/cash are the only value numbers on screen (`view-model.ts:284-291`). - still open
  - No market-ready state: `cullClassForHerd` yields `ready`/`not_ready` from the market weight (`livestock-cohorts.ts:1495-1515`) and `nutrition.readyForMarket` exists in the projection (`observe-alerts.ts:3670-3675`), but neither is shown. - _likely addressed - verify_ (wave: "complete herd projection")
  - The empty herd board has no brooder empty state, cost or restart path (`animals-desk.tsx:934-935`). - still open
  - Brooder assessment (`livestock-husbandry.ts:454-467`) and `perform_species_chore` chores `check_brooder`, `manage_litter`, `mortality_pickup` (`species-husbandry.ts:43-52`) have no guided entries in `action-catalog.ts`. - still open
  - The AI cockpit shows tool names and error codes only (`TranscriptEntryView`, `protocol.ts:270-277`); no batch phase, sale decision or grade outcome. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
