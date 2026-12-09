# Biological seed treatments and inoculants - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-06-biologicals.md` against the current FarmBench dashboard.

## Verdict

Partially supported - biological amendments can be applied and their active factors read through generic tools, but there is no product comparison, no `Treat seed` step in planting, and no stacking meter.

## What the prompt asks for

- Present biologicals as two distinct products with distinct purposes, durations and prices (mycorrhizal inoculant and seed treatment).
- Apply them at the right moment - at planting for seed treatment, around establishment for inoculant - and see the effect as a temporary boost.
- Make stacking honest: active amendments, slots left and the uptake factor against its cap.
- Teach that biologicals expire: plan reapplication rather than expecting a permanent fix.
- Connect the boost to observable crop health and the harvest report.
- Guided Farm: a `Treat seed` step in the planting wizard, a `Biologicals` row in Amendments, a `Root boost active` chip on the crop card, a `Plan reapplication` suggestion near expiry.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`, product picker with both products, stacking panel.
- AI cockpit: an amendment timeline with the model's timing choice and headroom.
- Product cards with price, duration and purpose, stacking meter, active boosts list, planting step, expiry suggestion, history.
- Warnings when the cap is reached, specific failures, planting work-order integration, accessibility.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Choose between the two products | partial | partial | no | `apply_soil_amendment` (`soil-amendments.ts`) takes an `amendmentId`; the Guided dialog renders a plain select with no purpose, duration or price |
| Treat seed during planting | no | no | no | `plant_field` (`field-work.ts`) has no seed-treatment input; the planting wizard is the generic `ActionDialog` |
| Apply inoculant to a field | partial | partial | partial | Guided chore `Apply soil amendment`; engine call succeeds if the amendment id is valid |
| View active boosts and remaining days | partial | partial | no | `get_amendment_status` returns active records and `uptakeFactor`/`waterFactor`, shown as inbox text in `inbox-card.tsx` |
| Stacking meter (slots and cap) | no | no | no | `amendmentCount` exists in `FieldObservation` but is dropped by `view-model.ts`; no cap UI |
| Expiry suggestion and reapplication | no | no | no | `suggestions.ts` has no amendment rule; no reminder surface |
| Harvest comparison | no | no | no | No season report in Guided Farm; `RunDetail.tsx` shows the final score |
| AI amendment timeline | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has no planting-wizard step concept: `plant` opens one flat dialog. Seed treatment must be chosen before the order is submitted, which the current form cannot express.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show product purpose, duration, current uptake factor, factor after applying or slots after.
- `src/_astro/src/game/view-model.ts` drops the active amendment effects from the field and crop cards, so `Root boost active` has nowhere to live.
- `src/_astro/src/components/game/shop-dialog.tsx` shows no biological shelf or product cards.
- There is no expiry suggestion or reminder, no stacking panel and no history.
- The AI cockpit has no view of the model's timing decision.

## Proposed UX

- **Planting wizard step (before review):** an optional `Treat seed` checkbox with `Seed treatment - $15/acre - 60 days - early-season protect and boost` in the summary, and a note that treated seed cannot be untreated later. Price is added to the seed cost line.
- **Biologicals row (Amendments section):** two product cards side by side - `Mycorrhizal inoculant - $26/acre - 120 days - root uptake boost` and `Seed treatment - $15/acre - 60 days - early-season protect and boost` - each with a one-line purpose and an `Apply` action.
- **Stacking meter:** `4 of 6 amendment slots`, a bar for the uptake factor with the cap marked, and `More amendments stop helping past the cap`.
- **Active boosts list:** one row per product with a duration bar, `Day 30 of 120`, and `Expires before tasseling`-style notes.
- **Expiry suggestion:** `Inoculant on Field 2 expires in 10 days - reapply before the dry spell?` with a one-click prefilled order.
- **Warnings before commitment:** `The uptake cap is reached - this product will add slots but no further uptake`, with an explicit `Apply anyway` choice.
- **Failure copy:** `This field has no amendment slots left (6 of 6)` with the active list and next expiry; `Seed treatment must be chosen before the planting order is submitted` returns to the wizard step.
- **Harvest comparison:** a report line comparing the treated crop with the field's own history.
- **AI cockpit:** an amendment timeline with the model's product and timing choice and the headroom it saw.

## Data and server needs

- Project amendment records with product name, start/expiry, effect and slots used into `TurnContext` (`protocol.ts`).
- Add biological product metadata (purpose, duration, price per acre) to the amendment or product projection.
- Extend `PreviewResult.details` for `apply_soil_amendment`: cost, factor before/after, slots after, cap reached.
- Add a seed-treatment input to the planting flow. If `plant_field` cannot accept it, this is an engine gap (see core dependencies) and the wizard step must be disabled with an explanation rather than faked.
- Inventory of biological products with units and price.
- Expiry reminder surface (client-derived from the projection, or a `SessionDetail` reminder model).
- Harvest comparison data from the run report.

## Accessibility

- Products are distinguished by name and purpose text, not colour or icon.
- Durations are days plus a bar; the stacking meter has a numeric value and a cap label.
- The planting step is keyboard-reachable and included in the order summary.
- Reduced motion keeps bars static.
- Long amendment lists are sortable by expiry.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between seed treatment and the inoculant.
- [ ] The stacking meter shows slots and the uptake cap before applying.
- [ ] Active boosts are visible on the field and expire with a notice.
- [ ] Reapplication is one action from the expiry suggestion.
- [ ] Cash and inventory move exactly once, and rejections are specific and non-destructive.

## Core dependencies (out of scope)

- Amendment profiles, effect sizes, durations, stacking caps and uptake-factor maths are engine-owned.
- Whether seed treatment is priced as part of the seed order or its own ledger line is an engine decision; the UI must show the same number the engine charges.
- The 120-day and 60-day durations and their persistence are engine state.
- If the engine has no seed-treatment hook in planting, adding it is core work; the UI must not pretend the treatment was applied.
