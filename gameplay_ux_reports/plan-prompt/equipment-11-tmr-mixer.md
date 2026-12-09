# TMR mixer wagon - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-11-tmr-mixer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - `mix_tmr` is a real schema form and feed inventory is listed, but Guided hides it under More tools and there is no ration builder, balance meter or milk-response card.

## What the prompt asks for

- Make a complete ration a satisfying recipe: four components, visible proportions, a mix order and an obvious "balanced" state.
- Teach that omissions cost milk and health, and that a partial ration is not a cheap ration.
- Show feed inventory, wagon fuel and batch capacity before committing.
- Make the dairy response legible: milk, components, SCC and health move because of the ration.
- Fold wagon condition, service, breakdown and winter lay-up into the same feeding ritual.
- Keep every mix traceable with its cost and outcome.
- Provide a Feed card, Ration Builder, milk-response card, wagon detail, shop compare and mix log.
- Support a crew feeding duty, a standing feeding plan and an auto-feeder handoff, with every automatic mix reviewable in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Feed the herd from a card | partial | yes | no | "Feed a herd" maps to `manage_livestock action=feed` (`action-catalog.ts:182-190`); no TMR card |
| Build a four-component ration | no | partial | no | `mix_tmr` has a full schema (`inputs.ts:606-652`) but is only a specialist action in More tools (`GameScreen.tsx:816-824`) |
| See component inventory while building | no | partial | no | Holdings aggregates inventory by product (`holdings-card.tsx:119-138`); the form's `hayLotId` etc. get no entity options (`entity-options.ts:81-98`) |
| Balance verdict / missing component | no | no | no | No balance projection exists; only schema hints |
| Mix-order and batch size | no | no | no | Not modelled in the form beyond key order |
| Preview feed, diesel, hours, cost, milk delta | partial | partial | no | Generic preview (`preview-results.tsx:12-58`); `mix_tmr` posts fuel/wear but no typed preview fields |
| Next-day milk response | no | no | no | Herd tiles are id/species/head only (`view-model.ts:90-104`); dairy status goes to inbox text |
| Wagon condition, fuel, calibration | no | partial | no | Holdings shows condition/down (`holdings-card.tsx:64-81`); fuel and calibration come from `get_machinery_status` inbox JSON |
| Saved rations / presets | no | no | no | No preset storage exists |
| Traceable mix log | partial | partial | no | Browser-local journal (`language.ts:117-153`) and generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No ration recipe surface.** The player gets a long generated form with component lot ids and kilograms, not four named rows with inventory chips, a stacked proportion bar and a "Complete - balanced" verdict.
- **Lot pickers are unpopulated.** `mix_tmr` asks for `hayLotId`, `silageLotId`, `grainLotId`, `proteinLotId` and `mineralLotId`, but entity options only alias `lotId` into `inventoryLotId`/`sourceLotId` (`entity-options.ts:95-97`), so these are free-text fields.
- **No milk/health response card.** The engine records the dairy top-dress, but the dashboard never compares forecast to actual milk, SCC or health after a mix.
- **Pad, frozen-silage and soaked-hay inputs are bare controls.** `padWaterFraction`, `padTemperatureC`, `silageFrozen` and `haySoaked` render as plain numbers/booleans with no condition warning or "mix anyway" explanation, even though `tmrMixing` already summarises frozen feed and untrafficable pads in the observation (`observe.ts:2956-2985`).
- **No wagon detail.** Fuel, engine hours, service due and calibration debit are not on any screen; the mixer is one row in Holdings plus an inbox dump.
- **No saved ration per herd stage.** Every mix is rebuilt from scratch.
- **AI review is missing.** The cockpit shows logs, not the model's ration, components, rejections or milk follow-up.

## Proposed UX

- **Feed the herd card** on the farm board for each dairy herd: herd size, days of feed on hand, today's ration, last mix outcome and a milk-response sparkline.
- **Ration Builder dialog**: four component rows (hay, silage, cattle-grain, mineral-mix) with inventory chips ("hay 42 t", "mineral-mix 3 days"), kg steppers, a stacked proportion bar, a mix-order list with move up/down, a batch-size toggle (kg per cow vs batch total), a balance verdict ("Complete - balanced" / "Missing mineral-mix - milk and health will drop"), and condition warnings with a "mix anyway" choice.
- **Preview drawer**: batch weight, components consumed, diesel, mixing hours, cost per cow, expected milk/health delta, storage used.
- **Milk response card** the next day: actual versus forecast, with a link back to the mix that caused it.
- **Wagon asset page**: condition ring, engine hours, service due, calibration status, fuel level, pad/yard badge.
- **Mix log table** with composition, cost and next-day milk delta.
- **Primary flow:** Feed card -> balance meter highlights the missing component -> open Ration Builder -> adjust components and order -> preview -> Mix (or Save ration) -> milk card next day.

## Data and server needs

- Expose lot-level feed inventory (lot id, product, kg, quality) in `TurnContext` instead of only product aggregates (`observation.ts:112-148`).
- Promote the existing `tmrMixing` observation block (`observe.ts:2956`) into a typed `TmrView`: lots, components, grain share, calibration debit, frozen silage, soaked hay, pad water/temperature, traffic override.
- Add herd dairy status (milk, components, SCC, health flags, withdrawal) to the hard projection; it currently only arrives through `get_herd_status`/`manage_dairy` inbox text.
- Include wagon fuel, hours, condition and calibration in the machinery view.
- Return typed `mix_tmr` preview details (cost, diesel, hours, expected milk/health delta) rather than primitive key/values.
- Add lot-id aliases (`hayLotId`, `silageLotId`, ...) to `buildEntityOptions` so the form can pick real lots.

## Accessibility

- The Feed card opens with Enter; component steppers take arrow keys; the mix-order list supports move-up/move-down buttons; Mix is the only primary action.
- The balance meter uses text and icons, not colour alone ("3 of 4 components").
- Reduced motion disables wagon animation and number tweening.
- Quantities always show units (kg, t, L, h) and per-cow cost is labelled as such.
- Long ration names wrap rather than truncate; the mix log is a real table with headers.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The balance meter names the missing component and its expected effect before mixing.
- [ ] The mix preview shows feed, diesel, hours, cost and expected milk/health delta.
- [ ] The next-day milk card compares actual to forecast and links to the mix.
- [ ] A short component queues the job with a restock next step; no silent partial ration.
- [ ] A forced mix in mud/frozen conditions records the penalty and shows it afterwards.
- [ ] Feed, cash, hours and condition each change exactly once per mix.
- [ ] Wagon service, repair, lay-up and resale are reachable from the same asset page.

## Core dependencies (out of scope)

- The exact milk-yield, SCC and herd-health response to a ration, feed digestibility and per-component nutrient math are engine-owned.
- Batch capacity and the mixer's tank default must come from the engine; do not show a capacity the simulation does not enforce.
- Whether a mixer-specific calibration debit is consumed by settlement is engine-dependent; if it is not live, show calibration as read-only status.
- Diesel pricing, maintenance cost, repair downtime and auction economics are engine numbers; the UI displays the final amounts.
