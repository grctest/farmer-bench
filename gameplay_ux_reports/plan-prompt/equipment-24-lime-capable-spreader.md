# Lime-capable spreader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-24-lime-capable-spreader.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Lime card is the strongest equipment surface in the dashboard, with a pH gauge against the target band, the engine's tons-per-acre recommendation, expected pH delta, stale-lime badge, kit state and one-click buy/kit paths, but the incorporation choice that decides whether the pH step is 30% or full is not on the form, lime lots have no freshness date, and the 7-day spreader lead has no tracker.

## What the prompt asks for

- Soil pH and lime need visible and actionable: a pH map, a recommendation and a clear "lime here" state.
- Lime as slow and conditional: fresh lime, an acidic field, time to react; stale lime on a high-pH field is money wasted.
- The `lime_spreader_kit` requirement made obvious - a kit-less spreader cannot carry lime.
- The expected pH change shown before tons are spent.
- The 7-day acquisition lead and trafficability window respected.
- Wear, service, breakdown, repair and lay-up on the same asset page.
- Guided "Lime needed" card, a Lime Planner with a pH gauge and expected delta, a kit-required card and a next-season response card.
- Manual: spreader in the roster; `fertilize` form with field, product, rate and tractor; factory-option panel; lime inventory; repair and lay-up.
- AI cockpit: a lime job view with field choice, tonnage, expected vs actual pH, kit status and cost.
- Preview: tons, hours, diesel, cost, expected pH delta, stale/sufficient/wet warnings attached to the same numbers.
- Receipt keeps settled tons, pH forecast, cost and the application date on the field.
- Failure recovery: lead not cleared, no kit, no lime, wet/frozen field, unqualified operator, grounded spreader, retry without double tons or duplicate pH record.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spreader purchasable with price, hp, width, lead | partial | partial | no | Catalog 75 hp, 12.2 m, 7-day lead (`equipment.json:636-662`); dealer rows and lead line (`shop-dialog.tsx:265-297`) |
| Lime kit option explained and fixable | yes | partial | no | Kit badge and "Add lime kit" button (`lime-card.tsx:230-245,356-378`); option list (`action-fields.ts:618-630`) |
| Attach spreader to a tractor | partial | partial | no | Implement configure flow (`equipment-desk.tsx:2060-2140`); attached tractor shown on the card (`lime-card.tsx:242-247`) |
| Per-field pH with target band | yes | partial | no | pH gauge with target (`lime-card.tsx:318-333`; `observe-alerts.ts:3516-3525`) |
| Plain lime verdict (acidic / in band / ceiling) | yes | no | no | `limeVerdict` (`lime-card.tsx:129-149`) |
| Engine tons-per-acre recommendation and total | yes | partial | no | `limeAdvice.tonsPerAcre/totalTons` (`observe-alerts.ts:3530-3540`); printed (`lime-card.tsx:334-345`) |
| Expected pH delta labelled a forecast | yes | partial | no | "pH 5.6 -> 5.9 (est. +0.3)" (`lime-card.tsx:341-345`); advisory basis in the projection |
| Lime freshness date | partial | partial | no | Stale badge only (`lime-card.tsx:285-288`); no lot date or inventory list |
| Lime inventory tons on hand | yes | partial | no | Header badge (`lime-card.tsx:248-251,117-126`) |
| Buy lime | yes | partial | no | `Buy lime` prefilling `order_input` (`lime-card.tsx:252-263,174-187`) |
| Apply lime with field and rate | yes | yes | no | `apply_lime` action (`action-catalog.ts:331-342`) with `tonsPerAcre` and `spreaderId` (`action-fields.ts:574-577`) |
| Incorporation choice (full vs 30% pH credit) | no | no | no | Engine reads `incorporationPlanned`/`incorporation_planned` (`registry-work-order-lime.ts:117-119,176-179,201-203`); not in the form fields |
| Kit refusal with one-click path | partial | partial | no | Engine `LIME_SPREADER_REQUIRED` with enabling tool (`registry-work-order-lime.ts:162-175`); card disables with a title (`lime-card.tsx:290-313`) |
| Sufficiency and staleness warnings before commit | partial | partial | no | Engine warnings on the result (`registry-work-order-lime.ts:210-235`); card shows band verdict and stale badge, not the warning text |
| 7-day lead tracked after purchase | no | no | no | Lead appears only as a shop/holdings fact (`shop-dialog.tsx:294-297`); delivery window on the dossier (`equipment-desk.tsx:1584-1605`) |
| Hopper loads | no | no | no | Engine returns `hopperLoads` at 400 kg (`registry-work-order-lime.ts:22,101,251-255`); no UI shows it |
| Lime application log and pH response | no | no | no | Only `limeStatus` badge (`lime-card.tsx:289-294`); no history |
| Spreader asset page: condition, service, calibration | partial | partial | no | Dossier and calibration board (`equipment-desk.tsx:1410-1480,1662-1730`) |
| Repair, lay-up, auction | partial | partial | no | Repair/resume, cold watch `lay_up_machine` (`equipment-desk.tsx:405-410,1082-1240,1755-1830`) |
| Retry guard | partial | no | no | Engine books once per order; no UI retry state |
| AI lime job view | no | no | no | Generic decision trace (`decision-trace-panel.tsx:163-230`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The incorporation flag is the single biggest trust gap: the engine credits roughly 30% of the pH correction on a surface pass and full credit only with explicit incorporation (`registry-work-order-lime.ts:176-179,201-203,258`), yet the form offers only tons and spreader (`action-fields.ts:574-577`), so the player can only reach it through the JSON editor.
- Freshness is a boolean. `limeStale` is shown as a badge but the lime lot's age, source and date are not, and there is no lime inventory panel (`lime-card.tsx:285-288`).
- The lead is not a plan. Nothing compares the 7-day delivery with the field's window or offers a contractor alternative; the delivery line is buried in the holdings/dossier.
- The hopper-load count is returned by the tool and never shown, so a 400 kg hopper that forces several loads is invisible before commit.
- The kit refusal is a disabled button with a tooltip plus a separate kit button; the engine's refusal text and enabling tool are not surfaced inside the row.
- Sufficiency and staleness warnings exist engine-side but not in the preview; the card only shows the verdict badge.
- No lime log and no receipt: the date, tons and next-season pH response recorded on the field are not re-readable, the settled tons are not kept on the lime surface, and the "next-season response card" does not exist.
- No AI lime job view with expected versus actual pH.

## Proposed UX

- **Lime card** stays the hub but tightens: header keeps the kit badge, attached tractor and tons on hand; one `Buy lime` and one `Add kit`; each field row becomes a compact lime row with the pH gauge, verdict, recommendation and one `Spread lime`.
- **Lime Planner sheet** (opened from a row):
  - Header: field name, acres, pH now with the target band marker, and a plain verdict ("Acidic - lime will help").
  - Recommendation line: "2.1 t/ac recommended - 10.5 t over 5 ac", with the rate stepper bounded to the recommendation band and defaulted to it, unit chip `t/ac`.
  - Lime lot picker by name and freshness date, not id; stale lots marked "old - reduced response".
  - Incorporation choice as a first-class radio: `Surface pass` (about 30% of the pH step now) vs `Incorporate` (full credit, needs a pass). Default to the safer, clearly labelled option, never silently.
  - Spreader row: owned unit with kit state, attached tractor, condition, calibration; `Attach` or `Add kit` inline.
  - Preview block: tons, pH now -> expected (labelled forecast), hopper loads, hours, litres, dollars, lime left in inventory, and stale/sufficient/wet warnings attached to the same numbers.
- **Kit refusal row**: "The spreader needs the lime kit to carry lime" with the one-click `Add lime kit` inside the refusal, not beside it.
- **Delivery strip** on the shop compare and the holdings row: "7-day lead - ordered today, ready day X", with `Contractor alternative` if one exists.
- **Receipt stage**: settled tons, rate, pH forecast, cost, application date, hopper loads; `Lime another field` and `Done`.
- **Lime log** in Records: field, day, tons, rate, pH before/after forecast and the measured response when a soil test arrives.
- Primary flow: field goes acidic -> Lime card -> planner -> rate and incorporation -> preview with warnings -> Spread lime -> receipt -> next-season pH check.

## Data and server needs

- The pH, band, rate, total tons and expected delta are already projected (`observe-alerts.ts:3516-3545`); add the incorporation-adjusted expected delta (or a `surfaceCreditOnly` flag), the hopper-load count and the lime lot freshness date.
- Project lime inventory lots (product, tons, received day, grade/source) instead of a single summed tonnage (`lime-card.tsx:117-126`).
- Add `incorporationPlanned` (or `incorporation_planned`) to the `apply_lime` input schema and the action's `extraInputs` so the choice is a real control.
- Project the spreader delivery date and the kit/lead state into the holdings and shop rows.
- Surface the engine's sufficiency and staleness warnings in the dry-run payload, not only the settled result.
- Project a lime history slice (field, day, tons, rate, pH before/after forecast, measured response) for the log.
- For the AI cockpit, tag lime steps with field, tons, expected versus actual pH, kit status and cost.

## Accessibility

- The planner is fully keyboard operable; the primary `Spread lime` action follows the preview in DOM order.
- The pH gauge uses labelled bands and a text verdict, not colour alone; the value, band and verdict are announced as text.
- Warnings use icon + text; the stale badge carries the word "stale".
- Reduced motion removes gauge animation and count-ups end on the settled value.
- Units are shown (t, t/ac, ac, h, L, hp, m); pH is explained as a scale with a target band; money uses separators.
- Tables (lime log, inventory) have headers and readable row heights.
- At 360 px the gauge, stepper and preview stack without horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- `Spread lime` matches its visible label, and the lot picker announces name plus freshness date.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be acidic or sweet and that crops have a preferred pH.
- **Likely misconception:** lime fixes a field instantly, or any field benefits. Lime is slow, needs a genuinely acidic field, and a surface pass credits only part of the correction, so the gauge and the incorporation choice must be visible before tons are spent.
- **First success:** lime one deficient field with the guided rate and see the pH forecast move and the field record the date.
- **Teaching order:** the pH gauge and target band -> the tons recommendation -> the kit requirement -> incorporation -> freshness -> lead time.
- **Safe practice:** a rejected job does not double-apply or double-charge, and stale or sufficient warnings appear before confirm.

## Usability risks

- **Spreading on a field already in the target band** - prevention: "This field is already in the target band - spreading now is unlikely to pay"; recovery: the planner suggests a different field.
- **Missing the lime kit** - prevention: the refusal names the kit with a one-click action; recovery: the kit action sits inside the refusal.
- **Using stale lime** - prevention: "This lime is old - expected pH change is reduced" with a buy-fresh shortcut; recovery: the lot panel shows the freshness date.
- **Expecting the full pH step from a surface pass** - prevention: the incorporation choice states the 30% versus full credit; recovery: the receipt and the next-season response card show what was credited.
- **Ordering too late** - prevention: the 7-day lead is on the shop and holdings rows; recovery: the contractor alternative if one exists.
- **A field greyed out with no reason** - prevention: disabled rows say "pH in band", "too wet" or "no lime inventory"; recovery: the row offers the fix.
- **A missing pH reading treated as neutral** - prevention: "pH not tested" instead of a mid-band marker; recovery: the planner offers a soil test.

## Emotional experience and pacing

- **Before:** diagnosis - the crop is telling you the soil is sour.
- **During:** measured, intentional spreading.
- **After:** patient hope - the pH response comes next season.
- **Peak and ending:** the pH delta preview settling is the peak; the next-season response card is the ending. Remove the waste of liming a sweet field.

## Juice and feedback moments

- **Lime applies** (level 2): the tons counter falls and the pH marker nudges toward the band; reduced motion: final marker; sound: spreader fan, opt-in.
- **pH gauge verdict** (level 1): the field marker and verdict text update; reduced motion: same; sound: none.
- **Kit required card** (level 1): the one-click kit action is highlighted; reduced motion: same; sound: none.
- **Stale lime warning** (level 1): the freshness chip turns amber with the word "stale"; reduced motion: same; sound: none.

## Open questions

- How quickly does pH respond, and will a student see the benefit in the same playthrough?
- Is the lime kit requirement memorable, or does it feel like arbitrary friction?
- Should the spreader be used for other products as well, and does that confuse lime?

## Acceptance criteria

- [ ] A student can lime a deficient field without reading JSON or a tool name.
- [ ] The kit requirement is explained and fixable in one click, inside the refusal.
- [ ] The expected pH delta is shown before tons are spent, labelled a forecast.
- [ ] The incorporation choice is a visible control that states its effect on the credited pH step.
- [ ] Lime freshness is shown as a date, not only a stale badge, and stale lime or an already-sufficient field produce plain warnings before confirm.
- [ ] The 7-day lead is visible before purchase and tracked after.
- [ ] Lime tons, hours, diesel and cash change exactly once.
- [ ] The lime log and pH response are inspectable.
- [ ] Retrying a rejected job does not double-charge or double-apply.
- [ ] No raw tool name, JSON or id appears on the lime surface; the lime lot is chosen by name with its freshness date, and the field by name with its pH.
- [ ] Tons are bounded (recommendation band and the hopper only if it binds), unit-labelled and defaulted to the recommendation.
- [ ] An untested field shows "pH not tested" instead of a mid-band marker.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the kit refusal path (refused, kit added, then allowed).

## Core dependencies (out of scope)

- The exact pH buffering, lime dissolution, crop-response and staleness math are engine-owned.
- The hopper capacity is a modeled weight; whether it caps a per-pass tonnage is engine-dependent - if it does not bind, do not draw a fill bar that pretends it does.
- Whether pH sufficiency or lime staleness is a hard booking gate is engine-dependent; the UI warns rather than promising a block it cannot enforce (the pH ceiling is the only enforced block, `registry-work-order-lime.ts:169-175`).
- Working width, tractor requirement, kit terms and lead time come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
