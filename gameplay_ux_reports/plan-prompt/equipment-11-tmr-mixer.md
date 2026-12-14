# TMR mixer wagon - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-11-tmr-mixer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `mix_tmr` is a real engine tool, the herd page lists ration records and the wagon appears in the equipment dossier, but there is no Ration Builder, balance meter, component inventory chips or milk-response card, and the tool is buried in More tools.

## What the prompt asks for

- Make a complete ration a satisfying recipe: four components, visible proportions, a clear mix order and an obvious balanced state.
- Teach that omissions cost milk and health, and that a partial ration is not a cheap ration.
- Make feed inventory, wagon fuel and batch capacity visible before the player commits.
- Make the dairy response legible: milk, components, SCC and health move because of the ration.
- Fold wagon condition, service, breakdown and winter lay-up into the same feeding ritual.
- Keep every mix traceable in records with its cost and outcome.
- Provide a morning Feed card, Ration Builder, Feed-short recovery card, milk-response card, wagon detail, shop compare and mix log.
- Support a crew feeding duty, a standing feeding plan, an auto-feeder handoff and day-by-day review in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Feed card / feed the herd | partial | yes | partial | `Feed a herd` maps to `manage_livestock action=feed` (`action-catalog.ts:214-225`); AI calls are listed in the transcript (`RunDetail.tsx:597-630`) |
| Build a four-component TMR ration | no | partial | no | `mix_tmr` accepts hay/silage/grain/mineral lot ids and kg (`inputs.ts:610-700`) but has no catalog definition, so it only appears as a specialist tool (`action-catalog.ts:1250-1264`) |
| Balance meter / missing-component verdict | no | no | no | The engine validates grain share and component bounds only on submit (`inputs.ts:753-769`); no pre-mix projection exists |
| Component inventory while building | partial | partial | no | `TurnContext.inventory` aggregates lots (`protocol.ts:1205`; `observation.ts:1082-1117`); the herd Feed tab shows ration records and reserves (`animals-desk.tsx:701-710`); no chips in the form |
| Mix order and batch size | no | no | no | The form lists flat lot/kg keys in schema order (`inputs.ts:624-655`) |
| Preview feed, diesel, hours, cost, milk delta | partial | partial | no | Generic engine preview lists sections and primitive details (`action-dialog.tsx:249-382`; `protocol.ts:1240-1248`); fuel and wear post in the handler (`inputs.ts:614-615`) |
| Next-day milk response | no | no | no | The Dairy desk shows tank, dump share, product units and health (`dairy-desk.tsx:143-230`); no forecast-versus-actual card |
| Wagon condition, fuel, calibration | partial | partial | partial | Equipment dossier gauges and tables (`equipment-desk.tsx:758-1039`); `MachineView` carries condition, fuel, hours, service, calibration (`observation.ts:886-980`) |
| Service / repair / lay-up / resale | partial | partial | no | Workshop and auction sections (`equipment-desk.tsx:1266-1330`); `laidUp` is projected (`observation.ts:975`) |
| Traceable mix log | partial | partial | partial | Mix composition persists on the tmr-ration lot (`inputs.ts:614-615`); journal is browser-local (`language.ts:117-153`); generic records (`records.ts:178-232`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No ration recipe surface.** The player gets a long generated form with lot ids and kilograms, not four named rows with inventory chips, a stacked proportion bar and a `Complete - balanced` verdict.
- **No balance feedback before submit.** The engine rejects a grain share outside 40-85% or a component outside its share bounds (`inputs.ts:753-769`) with `VALIDATION_ERROR`, so the first hint of an unbalanced ration is a failure after filling the form.
- **Lot fields are free text.** `hayLotId`, `silageLotId`, `grainLotId` and `mineralLotId` are plain string inputs; the generic input control offers no lot options (`action-dialog.tsx:536-549`).
- **No milk-response attribution.** The Dairy desk shows today's tank and product state (`dairy-desk.tsx:143-195`), but nothing compares the next day's milk to the forecast or links it to the mix.
- **Condition inputs are bare.** `padWaterFraction`, `padTemperatureC`, `silageFrozen` and `haySoaked` (`input-schema-fallbacks.ts:471-501`) render as plain numbers and booleans with no warning or `mix anyway` explanation.
- **No wagon page.** Fuel, hours, service and the calibration debit live only in the generic dossier; the mixer is one fleet row.
- **No saved ration per herd stage.** Every mix is rebuilt from scratch.
- **No TMR lesson.** The glossary defines TMR (`glossary.ts:199-204`) but the Feed flow never surfaces it.
- **AI review is shallow.** The cockpit transcript shows that `mix_tmr` was called, not the components, rejections or milk follow-up.

## Proposed UX

- **Feed the herd card** on the Dairy desk and herd page: herd size, days of feed on hand, today's ration, last mix outcome and a milk-response sparkline; a missing component is highlighted in the headline.
- **Ration Builder dialog**: four component rows (hay, silage, cattle-grain, mineral-mix) with inventory chips (`hay 42 t · 18 days`, `mineral-mix 3 days`), kg steppers, a stacked proportion bar, a grain-share gauge marked 40-85%, a mix-order list with move up/down, a batch-size toggle (kg per cow or batch total) and a balance verdict (`Complete - balanced` / `Missing mineral-mix - milk and health will drop`).
- **Mix preview drawer**: batch weight, components consumed, diesel, mixing hours, cost per cow and batch total side by side, expected milk/health delta marked `est.`, storage used, and a pad/forage-condition warning with a `Mix anyway` choice that records the penalty.
- **Milk response card** the next day: actual versus forecast, a delta chip and a link back to the mix that caused it.
- **Wagon asset page**: condition ring, engine hours, service due, calibration status, fuel level, pad/yard badge and an action row for service, repair, lay-up, reactivate and resale.
- **Saved rations** per herd stage, listed by name in the builder.
- **Mix log table** with composition, cost, conditions and next-day milk delta.
- **Primary flow:** Feed card -> balance meter names the short component -> open builder -> adjust components and order -> preview -> Mix (or Save ration) -> next-day milk card.
- **Labels and modes:** the balance meter and milk delta are projections marked `est.` until the next day settles; units are kg, t, L, h and currency. The Guided builder is `Human + advisor`, the Manual `mix_tmr` form is `Human`, a crew standing plan or auto-feeder handoff is `Hybrid`, and a model-run mix in the AI cockpit is `AI`.

## Data and server needs

- Expose feed inventory at lot level (lot id, product, kg, quality, days remaining) in `TurnContext` instead of only product aggregates (`observation.ts:1082-1117`).
- Add a typed `TmrView` to the herd or dairy projection: last mix composition, grain share, calibration debit, frozen-silage/soaked-hay flags, pad water/temperature, batch capacity and expected milk delta.
- Return typed `mix_tmr` preview details (component consumption, cost, diesel, hours, expected milk/health delta) rather than primitive key/values (`protocol.ts:1240-1248`).
- Project herd dairy status used by the desks (`scc`, `mastitis`, `milkingsPerDay`, `milkingsToday`) from `observe-views.ts:4694-4705` and `animal-care.ts:2294-2330` into the herd view.
- Give `mix_tmr` a catalog definition with lot-id aliases so the form can pick real lots (`action-catalog.ts:44-51` pattern; `input-schema-fallbacks.ts:471-501`).
- Keep the wagon's fuel, hours, condition and calibration in `MachineView` (`observation.ts:886-980`); add batch capacity only if the engine enforces one.
- Persist the milk-response comparison (forecast at mix time versus settled next-day milk) as a record so the card and log agree.

## Accessibility

- The Feed card opens with Enter; component steppers take arrow keys; the mix-order list supports move-up/move-down buttons; Mix is the only primary action.
- The balance meter uses text and icons, not colour alone (`3 of 4 components`).
- Reduced motion disables wagon animation and number tweening.
- Quantities always show units (kg, t, L, h), and per-cow cost is labelled as such beside the batch total.
- Long ration names wrap rather than truncate; the mix log is a real table with headers.

## Player mental model and learnability

- **Prerequisites:** the student knows a dairy herd eats a daily ration, that feed sits in inventory, and that milk responds to what the cows eat.
- **Likely misconception:** a partial ration is a cheap ration. Missing mineral-mix lowers milk and raises health flags, so the balance meter must name the missing component and its effect before Mix.
- **First success:** build the fixed four-ingredient guided ration, mix it, and see the next-day milk card compare actual to forecast.
- **Teaching order:** the Feed card, the four components, the balance verdict, mix order, cost per cow, then yard conditions and saved rations.
- **Safe practice:** a short component queues the job with a restock next step and never burns diesel on a silent partial ration; a rejected mix leaves inventory and cash unchanged.

## Usability risks

- **Mixing with a missing component** - prevention: the balance verdict reads `Missing mineral-mix - milk and health will drop` beside the Mix button; recovery: a restock shortcut, and the herd keeps its current feed state until the player acts.
- **Forcing a mix on a muddy or frozen pad** - prevention: a condition warning with the expected penalty and a wait option; recovery: the penalty is recorded in the log and shown afterwards if mixed anyway.
- **Reading per-cow cost as the batch total** - prevention: per-cow cost is labelled and the batch weight and total sit beside it; recovery: the mix log reconciles cost per mix.
- **Laying the wagon up and forgetting to reactivate (trust)** - prevention: the wagon shows `laid up` and unavailable until reactivated; recovery: the Feed card flags the herd unfed and links to activation. The expected milk delta stays `est.` with units, and the mix log shows the settled result.

## Emotional experience and pacing

- **Before:** custodial pride - the herd depends on this morning's ration.
- **During:** recipe-like focus as proportions balance and the mix order settles.
- **After:** satisfaction when milk follows the forecast; honest concern when health flags appear.
- **Peak and ending:** the balance verdict turning `Complete - balanced` is the peak; the next-day milk response is the ending. Remove the anxiety of an unexplained milk dip.

## Juice and feedback moments

- **Balance verdict settles** (level 1): the stacked proportion bar closes to 100% and the verdict text changes; reduced motion: instant verdict; sound: none.
- **Mix runs** (level 2): the wagon drum turns and the bunk fills; reduced motion: static fill with final numbers; sound: mixer hum, opt-in.
- **Milk response card** (level 2): actual versus forecast draw together on the sparkline; reduced motion: final numbers with a delta chip; sound: none.
- **Short component** (level 1): the missing row is outlined with the restock action; reduced motion: same; sound: none.

## Open questions

- Is per-cow cost or total batch cost the number a student understands better for choosing a ration?
- How many days does a milk-response signal need before it is attributable to the ration rather than noise?
- Should mix order be taught as fixed first, or shown as a free choice with a warning from day one?

## Acceptance criteria

- [ ] A student can build and feed a complete ration without reading JSON or a tool name.
- [ ] The balance meter names the missing component and its expected effect before mixing.
- [ ] The mix preview shows feed, diesel, hours, cost and expected milk/health delta.
- [ ] The next-day milk card compares actual to forecast and links to the mix that caused it.
- [ ] A short component queues the job with a restock next step; it never yields a silent partial ration.
- [ ] A forced mix in mud or frozen conditions records the penalty and shows it afterwards.
- [ ] Feed, cash, hours and condition each change exactly once per mix.
- [ ] The wagon's service, repair, lay-up and resale states are reachable from the same asset page.

## Core dependencies (out of scope)

- The exact milk-yield, SCC and herd-health response to a ration, feed digestibility and per-component nutrient math are engine-owned.
- Batch capacity and the mixer's tank default must come from the engine; do not show a capacity the simulation does not enforce.
- Whether a mixer-specific calibration debit is consumed by settlement is engine-dependent; if it is not live, show calibration as read-only status.
- Diesel pricing, maintenance cost, repair downtime and auction economics are engine numbers; the UI displays the final amounts.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - calibration state
- **Still open** (this report's own Gaps):
  - **No ration recipe surface.** The player gets a long generated form with lot ids and kilograms, not four named rows with inventory chips, a stacked proportion bar and a `Complete - balanced` verdict. - still open
  - **No balance feedback before submit.** The engine rejects a grain share outside 40-85% or a component outside its share bounds (`inputs.ts:753-769`) with `VALIDATION_ERROR`, so the first hint of an unbalanced ration is a failure after filling the form. - still open
  - **Lot fields are free text.** `hayLotId`, `silageLotId`, `grainLotId` and `mineralLotId` are plain string inputs; the generic input control offers no lot options (`action-dialog.tsx:536-549`). - still open
  - **No milk-response attribution.** The Dairy desk shows today's tank and product state (`dairy-desk.tsx:143-195`), but nothing compares the next day's milk to the forecast or links it to the mix. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - **Condition inputs are bare.** `padWaterFraction`, `padTemperatureC`, `silageFrozen` and `haySoaked` (`input-schema-fallbacks.ts:471-501`) render as plain numbers and booleans with no warning or `mix anyway` explanation. - still open
  - **No wagon page.** Fuel, hours, service and the calibration debit live only in the generic dossier; the mixer is one fleet row. - _likely addressed - verify_ (wave: "calibration state")
  - **No saved ration per herd stage.** Every mix is rebuilt from scratch. - still open
  - **No TMR lesson.** The glossary defines TMR (`glossary.ts:199-204`) but the Feed flow never surfaces it. - still open
  - **AI review is shallow.** The cockpit transcript shows that `mix_tmr` was called, not the components, rejections or milk follow-up. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
