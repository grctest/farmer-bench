# Biological seed treatments and inoculants - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-06-biologicals.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine ships two biological profiles with distinct durations and a stacking cap, and it already reads a treated seed lot at planting, but nothing in the game writes that treatment, no guided form can pick either product, and the dashboard never shows an active boost, its remaining days or the uptake headroom.

## What the prompt asks for

- Present the seed treatment and the mycorrhizal inoculant as two products with distinct purposes, durations ($15/ac for 60 days; $26/ac for 120 days) and timing.
- Treat seed inside the planting wizard, before the order is submitted, with the price in the seed summary and a note that treated seed cannot be untreated.
- Apply the inoculant around establishment from the field Amendments section.
- Show active boosts on the crop card with start day, remaining days and an `Expires before tasseling` style note.
- Show the stacking meter: slots used of six and the uptake factor against its 1.20 cap, with a caption that more amendments stop helping past the cap.
- Teach expiry: a `Plan reapplication` suggestion with a prefilled order rather than a permanent-fix expectation.
- Connect the boost to observable crop health and the harvest report against the field's own history.
- Guided Farm: `Treat seed` step, `Biologicals` row, `Root boost active` chip, reapplication suggestion.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment` with a product picker and stacking panel.
- AI cockpit: an amendment timeline with the model's timing choice and the headroom it expected.
- Warnings: `The uptake cap is reached - this product will add slots but no further uptake`; specific refusals for no slots, no inventory, late seed treatment.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two product cards with purpose, price and duration | no | no | no | Profiles and prices exist (`soil-amendments.ts:47-64`, `soil_amendment.json:41-61`); the UI lists amendment records as `id · name · until day` only (`crop-desk.tsx:415-437`) |
| Buy biologicals | partial | partial | no | Flat Inputs list with `Order` and no price or quantity (`shop-dialog.tsx:149-190`); `order_input` handles the product (`registry/inputs.ts:158-300`) |
| Treat seed at planting | no | no | no | Planting wizard has only Field and Operation steps (`crop-season-wizard.tsx:44-58`); the prepaid path reads `seedLot.seedTreatment` (`crop-completion.ts:1240-1252`) but no writer exists and `SeedLotState` has no such field (`foundation-seams.ts:192-210`) |
| Apply inoculant at establishment | no | partial | no | `amend` action exists (`action-catalog.ts:181-188`) but declares no product input, so the dialog shows only a field target (`action-dialog.tsx:71-83`) |
| Active boost chip with remaining days | no | no | no | No chip on the crop card or field card; `durationDays` is never rendered |
| Stacking meter: slots and uptake cap | no | no | no | `amendmentSlots` needs a reported cap (`input-plan.ts:354-404`); only `amendmentCount` is projected (`observe-views.ts:2838-2840`); cap 1.20 (`soil-amendments.ts:74, 478-491`) |
| Expiry notice and one-action reapplication | partial | partial | no | 30-day alert (`soil-amendments.ts:379, 418-426`) becomes `Handle apply_soil_amendment` (`suggestions.ts:291-305`); no prefilled order, no `Plan reapplication` |
| Effect on crop health and harvest report | no | no | no | Harvest attribution exists per field (`crop-desk.tsx:569-733`) but no amendment link; `biologicalYield` is engine-side |
| Warning at the uptake cap | no | no | no | Cap enforced in `amendmentUptakeFactor` (`soil-amendments.ts:478-491`); no UI warning |
| AI timing choice and headroom | no | no | no | Trace shows tool names and domains only (`decision-trace.ts:187-210`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The treated-seed path is unreachable: `crop-completion.ts:102-105` augments `SeedLotState` with `seedTreatment`, but the real `SeedLotState` (`foundation-seams.ts:192-210`) does not declare it and nothing in `src/farmbench` writes it, so `recordPrepaidAmendment(...,'seed_treatment')` (`crop-completion.ts:1247-1252`) never fires.
- There is no `Treat seed` step: the planting wizard is a two-step field/operation chooser (`crop-season-wizard.tsx:44-58`) and the planting form is the generic schema form.
- Neither biological can be chosen in the guided UI: `amendmentId` is absent from the `amend` action's inputs, and when amendment records exist the select is populated from record ids rather than products (`entity-options.ts:70-97`).
- The stacking meter does not exist and cannot be trusted: slots are aggregated across the whole farm (`input-plan.ts:354-404`) and no cap or uptake factor is projected (`observe-views.ts:2838-2840`).
- Active boosts are invisible: no remaining days, no start day, no expiry chip, and no indication that a boost has lapsed.
- The 30-day expiry alert is generic; it does not name the product, the field's next stress period or offer a one-click reapplication with the previous product and quantity.
- The shop gives no price, no per-acre unit and no purpose text for either product.
- Nothing on the crop card or harvest report links a treated stand to the boost it received, so the "quiet edge" cannot be felt or learned.
- The AI cockpit cannot show the timing choice or the headroom the model saw.

## Proposed UX

- **Planting wizard, `Treat seed` step (optional)**: two selectable cards - `Seed treatment · $15/ac · 60 days · protects and boosts early season` and `No treatment` - with the price added to the seed summary line and a note `Treated seed cannot be untreated later`. The step appears after the crop and lot are chosen and before review.
- **Field drawer > Amendments > Biologicals**: a product row per active boost with a duration bar, `Day 30 of 120`, `Expires Day 210 (before tasseling)`, the effect sentence and `Reapply`.
- **Stacking meter**: `4 of 6 amendment slots` with a six-pip strip, and `Uptake 1.08 of 1.20` with the cap as a labelled notch and the caption `More amendments stop helping past the cap`.
- **Product picker** in the apply dialog: the two biological cards plus compost and biochar, each with price/acre, duration, effect and a one-line purpose; the total updates as acres are read from the field.
- **Expiry suggestion**: `Inoculant on Field 2 expires in 10 days - reapply before the dry spell?` with `Plan reapplication` that prefills product, field and quantity and opens the apply dialog.
- **Harvest report**: a line `Biological boost: mycorrhizal inoculant active 96 of 120 days` beside the field's own yield history with a `Confounded by weather` note.
- **Primary flow**: open planting wizard -> choose crop and lot -> optionally treat seed -> review shows seed plus treatment cost -> plant -> crop card shows `Root boost active · 118 days left` -> near expiry the suggestion offers reapplication -> harvest report compares with history.

## Data and server needs

- Persist a seed-treatment choice: extend `SeedLotState` (`foundation-seams.ts:192-210`) and write it from `order_input` (or a dedicated `treat_seed` action) so the existing prepaid consumption (`crop-completion.ts:1240-1252`) becomes reachable.
- Project active amendment records per field with `amendmentId`, start day, `durationDays`, remaining days and end date; today only `amendmentCount` is exposed (`observe-views.ts:2838-2840`).
- Project `amendmentUptakeFactor`, `amendmentWaterFactor`, active count per id and the cap/penalty constants into the field view (`soil-amendments.ts:71-74, 478-519`).
- Add a stacking summary to the `apply_soil_amendment` dry-run details: `slotsBefore/After`, `uptakeBefore/After`, `capReached`, `overApplicationPenaltyCents` and `costCents`.
- Expose the amendment profile metadata (name, purpose, price/acre, duration, effect) to the client, or type the amendment product category in `context.products`.
- Prefill the reapplication action from the previous amendment lot and field so `Plan reapplication` is one action.
- For the AI trace, surface the tool arguments and a one-line summary for `apply_soil_amendment` and `plant_field` (`decision-trace.ts:97-138`).

## Accessibility

- Products are distinguished by name and purpose text, not colour or icon; each card has a labelled radio input.
- Durations are days plus a text bar (`Day 30 of 120`), and the stacking meter has a numeric value and a cap label.
- The planting step is keyboard reachable, participates in the order summary, and returns focus to itself after a validation error.
- Reduced motion: bars and the meter render final values instantly (`global.css:216-230`).
- Long amendment lists are sortable by expiry with a labelled sort control.
- Costs carry `$` and `/ac` units; the cap caption is text, not a colour change.

## Player mental model and learnability

- **Prerequisites:** the student is at the planting step and knows amendments have a cost and a duration.
- **Likely misconception:** the two products are interchangeable; the cards must separate the 60-day early-season seed treatment from the 120-day root inoculant by timing and purpose.
- **First success:** treat one seed lot, plant it and see `Root boost active` with its remaining days on the crop card.
- **Teaching order:** read both product cards -> check headroom -> treat seed -> watch the duration -> reapply from the expiry suggestion.
- **Safe practice:** the treatment step is optional and the apply preview changes nothing, so the first treated lot can be compared with an untreated one next planting.

## Usability risks

- **Treating seed after the order is submitted** - prevention: the treatment is a wizard step before review, with `cannot be untreated later` in the copy; recovery: the error returns to that step with the lot intact.
- **Not noticing the uptake cap** - prevention: the stacking meter marks 1.20 and the preview shows the factor after applying; recovery: the warning explains that slots are added but uptake is not.
- **Expiry slipping past a stress period** - prevention: the expiry suggestion names the field and the coming dry spell; recovery: `Plan reapplication` prefills the order in one action.
- **Trust risk: "boost" without evidence** - prevention: the effect is labelled as an estimate and the harvest report compares against the field's own history with a confound note; recovery: the record page keeps the settled duration and effect values.

## Emotional experience and pacing

- **Before:** a small, hopeful choice before planting, with the seed bag already open.
- **During:** quick comparison, one checkbox, and a price that lands in the summary without ceremony.
- **After:** reassurance as the boost stays visible on the crop card and then quietly expires.
- **Peak and ending:** the first emerged stand is the peak; the harvest comparison with the field's history is the ending. Remove the feeling that biologicals are a permanent fix.

## Juice and feedback moments

- **Seed treated** (level 2): the chip appears on the crop card and the planting summary gains the treatment line; reduced motion: instant chip; sound: none.
- **Boost expires** (level 1): the chip becomes `Expired` and the suggestion appears; reduced motion: same; sound: none.
- **Reapplied** (level 2): the duration bar refills and the uptake factor ticks up; reduced motion: instant values; sound: none.
- **Cap reached** (level 1, decision surface): the meter flattens with a `no further uptake` note; reduced motion: same; sound: none.

## Open questions

- Should seed treatment be shown in the seed cost or as its own line in the planting summary?
- Do students understand "uptake factor" better as a percentage or as a yield hint?
- Which product should the wizard recommend first, and should it recommend at all?
- Is an untreated control plot needed before a student can credit a biological for a better stand?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between the seed treatment and the inoculant.
- [ ] The stacking meter shows slots and the uptake cap before applying.
- [ ] Active boosts are visible on the field and expire with a notice.
- [ ] Reapplication is one action from the expiry suggestion.
- [ ] Cash and inventory move exactly once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The amendment profiles, effect sizes, 60/120-day durations, stacking caps and uptake maths are engine-owned (`soil-amendments.ts:28-74`).
- Whether seed treatment is priced inside the seed order or as its own ledger line is an engine decision; the UI must show the number the engine charges.
- A writer for `seedTreatment` on a seed lot is engine work; the UI cannot offer the step before it exists (`foundation-seams.ts:192-210`, `crop-completion.ts:1240-1252`).
- Applying to part of a field is not supported: the engine applies to the whole field (`soil-amendments.ts:276-278`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - amendment profile drawer/picker
- **Still open** (this report's own Gaps):
  - The treated-seed path is unreachable: `crop-completion.ts:102-105` augments `SeedLotState` with `seedTreatment`, but the real `SeedLotState` (`foundation-seams.ts:192-210`) does not declare it and nothing in `src/farmbench` writes it, so `recordPrepaidAmendment(...,'seed_treatment')` (`crop-completion.ts:1247-1252`) never fires. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - There is no `Treat seed` step: the planting wizard is a two-step field/operation chooser (`crop-season-wizard.tsx:44-58`) and the planting form is the generic schema form. - still open
  - Neither biological can be chosen in the guided UI: `amendmentId` is absent from the `amend` action's inputs, and when amendment records exist the select is populated from record ids rather than products (`entity-options.ts:70-97`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The stacking meter does not exist and cannot be trusted: slots are aggregated across the whole farm (`input-plan.ts:354-404`) and no cap or uptake factor is projected (`observe-views.ts:2838-2840`). - still open
  - Active boosts are invisible: no remaining days, no start day, no expiry chip, and no indication that a boost has lapsed. - still open
  - The 30-day expiry alert is generic; it does not name the product, the field's next stress period or offer a one-click reapplication with the previous product and quantity. - still open
  - The shop gives no price, no per-acre unit and no purpose text for either product. - still open
  - Nothing on the crop card or harvest report links a treated stand to the boost it received, so the "quiet edge" cannot be felt or learned. - still open
  - The AI cockpit cannot show the timing choice or the headroom the model saw. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
