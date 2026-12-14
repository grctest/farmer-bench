# Biochar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-05-biochar.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine prices, applies, stacks and expires biochar as a 730-day field amendment with a $9/acre over-application penalty and a 30-day expiry alert, but the dashboard reduces it to a generic amendment row: the guided apply form has no amendment picker, and no surface shows the two-season span, the uptake cap or the lease trade-off.

## What the prompt asks for

- Present biochar as a premium, long-lived amendment whose value is multi-season, not a per-crop input.
- Make the $98/acre commitment deliberate: total and per-acre cost, effect summary, duration and slot use before purchase.
- Show the two-season (730-day) duration plainly, with remaining days, and keep it attached to the field across crop changes and the year boundary.
- Keep stacking honest: slots used and the uptake factor against its 1.20 cap, visible before committing.
- Warn 30 days before expiry with `Renew` or `Lapse`, and keep an amendment history by field and season.
- Teach the stewardship question: improving leased land is a different bet from improving owned land, stated neutrally.
- Guided Farm: `Biochar` card in Shop > Inputs > Amendments, an `Amendments` section with a two-season timeline, and a `Long-term soil investment` suggestion on low-organic ground.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`, a biochar profile and the active amendment list.
- AI cockpit: an amendment timeline with the model's cost-versus-multi-season-payoff reasoning.
- Screens: biochar card, two-season strip, active row (`Day 120 of 730`, `Expires Day 850`), stacking meter, lease decision helper, history and an empty state.
- At harvest: compare the field with its own history and say whether the water-holding effect showed in a dry year.
- Warnings: `This purchase is larger than this season's expected return - the value is in the second season`.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy biochar from the shop | partial | partial | no | Inputs tab is a flat product list with an `Order` button and no price or quantity (`shop-dialog.tsx:149-190`); `order_input` accepts the product (`registry/inputs.ts:158-300`) |
| Apply biochar to a field | no | partial | no | Engine tool `apply_soil_amendment` (`registry/soil-amendments.ts:46-80`) and guided `amend` action (`action-catalog.ts:181-188`), but the action declares no extra inputs and the fallback schema has no required keys, so the form renders only a field target (`action-dialog.tsx:71-83`) |
| Price per acre and total before commit | partial | partial | no | Profile price $98/ac (`soil-amendments.ts:38-46`) and catalog price (`soil_amendment.json:32-40`); dry-run preview is supported (`registry.ts:790-840`) but cannot run without `amendmentId` |
| Two-season duration and remaining days | no | partial | no | Amendment row prints only `until day {untilDay}` (`crop-desk.tsx:415-437`); `durationDays` and `untilYearIndex` are never rendered; `untilDay` is capped at 730 (`soil-amendments.ts:301-307`) |
| Stacking slots and uptake cap | no | no | no | `amendmentSlots` needs a reported cap (`input-plan.ts:354-404`); field view carries only `amendmentCount` (`observe-views.ts:2838-2840`); cap 1.20 (`soil-amendments.ts:74, 478-491`) |
| Over-application penalty visible | no | no | no | $9/ac penalty charged for a third active record (`soil-amendments.ts:215, 263-275`); no UI reads `overApplicationPenaltyCents` |
| Expiry reminder with renew/lapse | partial | partial | no | 30-day alert (`soil-amendments.ts:379, 418-426`) flows to suggestions as `Handle apply_soil_amendment` (`suggestions.ts:291-305`); no renew prefill or lapse choice |
| Lease versus owned decision helper | no | no | no | No field-to-lease note in the field or crop desks; Land desk already joins fields to leases by `parcelId` (`land-desk.tsx:151`, `land-plan.ts:244-248`) |
| History by field and season | partial | partial | no | Field performance attributes harvest lots (`crop-desk.tsx:569-733`); amendment history is only the generic record page (`record-page.tsx:58-73`) |
| Water-holding / uptake effect shown in play | no | no | no | Engine applies `amendmentWaterFactor` and `amendmentUptakeFactor` (`soil-amendments.ts:478-505`); no dashboard readout of either |
| AI amendment timeline with reasoning | no | no | no | Trace groups calls by domain only (`decision-trace.ts:187-210`); cockpit has no amendment panel |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The guided apply form is effectively empty: `apply_soil_amendment` has no required-argument group (`registry.ts:446-569`), so `amendmentId` never reaches `action.inputs`; it can only be typed into the Expert JSON editor (`action-dialog.tsx:200-210`) or Manual's full schema form.
- When amendment records exist, the `amendmentId` select is fed from amendment record ids by `buildEntityOptions` (`entity-options.ts:70-97`) instead of the four catalog profiles - a student would see `AM-0-120-1` as a product name.
- The shop has no amendment section, no per-acre price and no quantity field: `Order` prefills only `productId` (`shop-dialog.tsx:170-181`) and `order_input` is not given a quantity input by the guided form either.
- `untilDay` is a day-of-year stamp capped at 730 (`soil-amendments.ts:301-307`), so the crop desk can print `until day 730` for a biochar applied on day 100 - impossible in a 365-day calendar - while the true end (`durationDays` + `untilYearIndex`) is ignored (`crop-desk.tsx:431-433`).
- There is no two-season strip, no year-boundary marker, no remaining-days countdown, and no active-investment chip anywhere for amendments.
- `amendmentSlots` aggregates amendment records across the whole farm, not per field (`input-plan.ts:354-404`), and no cap is projected, so the "N of 6 slots" meter can be wrong and is usually `not reported` (`crop-desk.tsx:404-410`).
- The uptake factor and 1.20 cap are engine-only; the over-application penalty is charged silently.
- The 30-day expiry alert is generic and offers the apply tool, not a `Renew` action with the product and field already chosen; `Lapse` does not exist.
- Lease tenure never reaches the field decision: fields carry `parcelId` (`field-state.ts:33`) and leases carry `parcelId` (`land-state.ts:18`), but only the Land desk joins them.
- No suggestion targets a long-term soil investment; the only amendment-adjacent suggestion comes from the expiry alert (`suggestions.ts:291-305`).
- The AI cockpit shows tool names, not the amendment chosen, the slots expected or any multi-season reasoning.

## Proposed UX

- **Shop > Inputs > Amendments**: a small grouped section above the flat list with four amendment cards (`Compost $42/ac · 365 d`, `Biochar $98/ac · 730 d`, `Mycorrhizal inoculant $26/ac · 120 d`, `Seed treatment $15/ac · 60 d`), each showing effect sentences (`Nutrient uptake ×1.07`, `Water holding +12%`) and a `Buy` action that opens a quantity stepper with a live total (`40 ac × $98 = $3,920`). The generic product list stays below for everything else.
- **Field drawer > Amendments**: replace the flat record list with a small stack - a summary line (`2 of 6 slots · uptake 1.11 of 1.20 · water +12%`), one row per active amendment with a duration bar, `Day 120 of 730`, `Ends Day 100, Year 2`, effect chips and `Renew` near expiry - and an empty state `No long-term amendments on this field` with `Add an amendment`.
- **Two-season strip**: two labelled segments, `Season 1 - 365 d` and `Season 2 - 365 d`, with a `Today` marker and the remaining days in each; a year-boundary tick separates them so the persistence claim is visible, not asserted.
- **Apply dialog**: field, acres (read-only, whole field - the engine applies to `field.acres`), product picker with the four profiles, per-acre and total cost, effect summary before/after, `Slots 3 → 4 of 6`, `Uptake 1.11 → 1.16 of 1.20` (with a flat-cap warning), duration and end date, and a neutral lease line when the field's parcel has a lease.
- **Comparison table**: Compost vs Biochar columns for price/acre, duration, uptake, water holding, N credit and a `cost per season` row, so the premium is judged on the second season.
- **Lease note**: `This field is leased. Soil improvements stay with the land, not with you.` with `Learn more` opening the lease record; neutral tone, never a red warning.
- **Expiry notice**: `Biochar on F-2 expires in 30 days (Day 850)` with `Renew` (prefilled apply) and `Lapse`; both dismiss the alert.
- **History**: a per-field table of amendment, applied day, cost, duration and the following harvest yield versus the field's own prior seasons, with an explicit `confounded by weather` note.
- **Primary flow**: notice low organic matter or a dry-year hint -> open Amendments -> compare compost and biochar -> read slots, cap, duration, lease note and cost -> confirm -> see `Biochar active · 730 days` -> next season the chip still shows remaining days.

## Data and server needs

- Project amendment records into `FieldView` (or an `AmendmentView`) with `amendmentId`, `appliedYearIndex`, `appliedDay`, `durationDays`, `endYearIndex`, `endDay`, remaining days, per-record effect and `overApplicationPenaltyCents`; today `observe-views.ts:2838-2840` exposes only `amendmentCount`, and the raw records arrive through the generic walker (`records.ts:178-231`) with a 14-field cap (`records.ts:125`).
- Add field-scoped slot use, active count per amendment id and the current `amendmentUptakeFactor` / `amendmentWaterFactor` / `amendmentNitrogenCredit` to the field projection (engine functions at `soil-amendments.ts:478-519`).
- Project the amendment profiles (name, price/acre, duration, effects) into `TurnContext`, or expose them through `context.products` with a typed amendment category so the picker never falls back to record ids.
- Extend the `apply_soil_amendment` dry-run `details` with `costCents`, `costPerAcreCents`, `acres`, `slotsBefore/After`, `uptakeBefore/After`, `capReached`, `durationDays` and `endDay/endYearIndex`; the tool is dry-runnable through the field_work domain (`registry.ts:790-840`).
- Carry the lease identity for a field: `FieldState.parcelId` (`field-state.ts:33`) joined to `LeaseAgreement.parcelId` (`land-state.ts:18`) in the field context, or add `leaseId` to the field projection.
- Keep the harvest comparison sourced from run reports and label it an association; the engine owns yield effects.
- In the AI trace, expose the tool arguments and a one-line summary for `apply_soil_amendment` so the cockpit can name the amendment, acres and cost (`decision-trace.ts:97-138`).

## Accessibility

- Keyboard: amendment cards are a radio group, the quantity stepper is a spinbutton with `+`/`-` buttons, and the two-season strip is a labelled list, not a canvas.
- Duration is always days plus a text segment (`Season 1, 365 days`), never a bar alone.
- Cost is shown per acre and total with the `$` and `ac` units; effect rows are sentences, not icon-only chips.
- The stacking meter carries `3 of 6 slots` and `1.11 of 1.20` as text; the cap is a labelled notch with an accessible name.
- The lease note is plain text with a link, not colour or an icon alone.
- Reduced motion: bars render final values instantly; no fill animation is required for meaning (`global.css:216-230`).
- Contrast: the duration bar and the cap notch keep WCAG AA against the card, and the `Today` marker has a text label.

## Player mental model and learnability

- **Prerequisites:** the student has seen one amendment and knows amendments are field-level records with a cost and a duration.
- **Likely misconception:** biochar is just expensive compost, and the benefit follows the crop rather than the field; the comparison must show 730 versus 365 days and the strip must survive a crop change.
- **First success:** apply biochar to a small field, see `Biochar active · 730 days`, then change crop and still find the chip with its remaining days.
- **Teaching order:** compare compost and biochar -> read slots and the cap -> read the lease note -> apply -> check the chip after the year boundary -> read the harvest comparison.
- **Safe practice:** the comparison drawer and the apply preview change nothing until confirmation, so a student can weigh $98/acre against $42/acre without spending.

## Usability risks

- **Buying more than the cap helps with** - prevention: the apply dialog shows slots and the uptake factor before and after, with a flat-cap warning; recovery: the result names the active list and next expiry instead of a bare refusal.
- **Regretting the spend in season one** - prevention: the two-season strip and the `value is in the second season` warning appear before confirmation; recovery: the history keeps the following harvests so the payoff is visible later.
- **Improving leased land unknowingly** - prevention: the neutral lease note sits beside the cost on the apply dialog; recovery: the lease record is one click away before, not after, the commitment.
- **Trust risk: misreading the end date** - prevention: the UI uses `durationDays` plus the applied date and shows `Ends Day 100, Year 2`, never the capped `untilDay`; recovery: the record page still exposes the raw stamp for audit.

## Emotional experience and pacing

- **Before:** the tension of a large, slow purchase on ground that may not be yours.
- **During:** deliberate commitment - acres, product, cost, slots, duration, lease note.
- **After:** patience rewarded - the dry spell tests the water-holding claim and the second season still shows the chip.
- **Peak and ending:** the dry-spell moisture reading is the quiet peak; the surviving second-season chip with remaining days is the ending. Remove the buyer's remorse of season one.

## Juice and feedback moments

- **Biochar applied** (level 2): the first segment of the two-season strip fills and the field chip appears with `730 days`; reduced motion: instant segments; sound: none.
- **Year boundary survived** (level 3, milestone): the second segment lights and the chip keeps its remaining days; reduced motion: static segment highlight; sound: none.
- **Cap reached** (level 1, decision surface): the uptake meter flattens at 1.20 with a `no further uptake` note; reduced motion: same; sound: none.
- **Expiry reminder** (level 1): an Inbox row with `Renew` and `Lapse`; reduced motion: same; sound: none.

## Open questions

- Should the game model any compensation for soil improvements on leased land, or only state them?
- Is a two-season strip clear enough, or does the player need a dollar-per-season comparison?
- What harvest evidence would convince a student that biochar helped in a dry year?
- Does a 730-day bar read as an investment or as an impossibly long wait?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why biochar costs more than compost and why it might still be worth it.
- [ ] The two-season duration is visible before purchase and after application, using the authored duration rather than the capped stamp.
- [ ] Slots and the uptake cap are shown before the player commits.
- [ ] The effect persists across the year boundary and the chip still shows remaining days.
- [ ] An expiry reminder offers renew or lapse before it expires.
- [ ] The lease note appears before application on leased ground.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- Applying to part of a field: the engine applies to `field.acres` and charges the whole field (`soil-amendments.ts:276-278`); the prompt's acres input is not an engine capability.
- The biochar profile, effect sizes, 730-day duration, stacking caps and nutrient effects are engine-owned (`soil-amendments.ts:28-74`).
- Whether biochar is a catalog SKU or an engine profile is a catalog decision (`soil_amendment.json:32-40`).
- Lease compensation for soil improvements is not modelled; the UI only states that improvements attach to the field.
- Persistence across the year boundary and the 730-day invariant are engine state (`soil-amendments.ts:173-209`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - amendment profile drawer/picker
- **Still open** (this report's own Gaps):
  - The guided apply form is effectively empty: `apply_soil_amendment` has no required-argument group (`registry.ts:446-569`), so `amendmentId` never reaches `action.inputs`; it can only be typed into the Expert JSON editor (`action-dialog.tsx:200-210`) or Manual's full schema form. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - When amendment records exist, the `amendmentId` select is fed from amendment record ids by `buildEntityOptions` (`entity-options.ts:70-97`) instead of the four catalog profiles - a student would see `AM-0-120-1` as a product name. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The shop has no amendment section, no per-acre price and no quantity field: `Order` prefills only `productId` (`shop-dialog.tsx:170-181`) and `order_input` is not given a quantity input by the guided form either. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - `untilDay` is a day-of-year stamp capped at 730 (`soil-amendments.ts:301-307`), so the crop desk can print `until day 730` for a biochar applied on day 100 - impossible in a 365-day calendar - while the true end (`durationDays` + `untilYearIndex`) is ignored (`crop-desk.tsx:431-433`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - There is no two-season strip, no year-boundary marker, no remaining-days countdown, and no active-investment chip anywhere for amendments. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - `amendmentSlots` aggregates amendment records across the whole farm, not per field (`input-plan.ts:354-404`), and no cap is projected, so the "N of 6 slots" meter can be wrong and is usually `not reported` (`crop-desk.tsx:404-410`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The uptake factor and 1.20 cap are engine-only; the over-application penalty is charged silently. - still open
  - The 30-day expiry alert is generic and offers the apply tool, not a `Renew` action with the product and field already chosen; `Lapse` does not exist. - still open
  - Lease tenure never reaches the field decision: fields carry `parcelId` (`field-state.ts:33`) and leases carry `parcelId` (`land-state.ts:18`), but only the Land desk joins them. - still open
  - No suggestion targets a long-term soil investment; the only amendment-adjacent suggestion comes from the expiry alert (`suggestions.ts:291-305`). - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
  - The AI cockpit shows tool names, not the amendment chosen, the slots expected or any multi-season reasoning. - _likely addressed - verify_ (wave: "amendment profile drawer/picker")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
