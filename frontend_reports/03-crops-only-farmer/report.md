# The strictly crops-only farmer

## Verdict
**Playable with manual fallback.** Guided Farm covers the plant-tend-harvest spine well, but storage and every marketing/logistics path are Manual-only, and grain storage is blocked by lot and structure ids the UI cannot supply.

## Player loop
Order seed, fertilizer, lime and crop protection, plant a field, scout and spray, fertilize and irrigate, harvest, dry and store grain, haul to the elevator and sell spot or on contract, then reconcile a fixed-seed rotation through input, fuel, drying, freight and receivable costs to cash and NAV.

## Required actions
- Orientation: `get_field_status`, `get_crop_guide`, `get_observation`, soil/weather reads, `get_action_capacity`.
- Acquisition: `order_input`, `get_input_market`.
- Work orders: `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field`, `activate_work_order`, `start_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`.
- Tending: `scout_field`, `soil_test`, `manage_water_ops`, `set_tillage_system`, `terminate_crop`, cover crop/rotation tools, `apply_soil_amendment`.
- Harvest and storage: `store_grain`, `manage_storage`, `store_root_crop`, `manage_harvest`.
- Marketing: `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full tool browser; entity pickers exist only for the eight `TurnContext` lists (`observation.ts:193-212`). The AI cockpit launches a separate benchmark job. The key Guided asymmetry is that its only sale action is `sell_product`, which redirects harvested crops to the spot/elevator tools Guided does not have.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Field / crop / soil / weather orientation | Yes - Check a field; today's weather | Yes - field and soil tools; seven-day weather card | Logs only | No growth-stage or pending-input timeline |
| Order seed / fertilizer / lime / chemical | Yes - Order supplies | Partial - product depends on schema key; supplier id hidden | No | No catalog picker; Shop unreachable (`GameScreen.tsx:112,760`) |
| Plant / spray / fertilize / lime / irrigate / harvest | Yes - one action each | Yes - field and machine pickers work | No | Implement id is not an entity option |
| Activate / pause / resume / cancel work order | No - only `till` calls `start_work_order` | Yes - work-order picker works | No | No work-order tray in Guided |
| Scout / soil test | Yes | Yes | No | Soil-test latency not shown as a pending item |
| Tillage / terminate / amend / rotation / cover crop | Partial - tillage, terminate, amend | Yes | No | No rotation or cover-crop view |
| Water operations | Partial - Irrigate only | Yes | No | No water-right or moisture view |
| Harvest / drying / storage | Partial - Harvest only | Partial - `store_grain` needs hidden lot and structure ids | No | Grain storage is not executable |
| Spot sale / elevator / contracts / limit orders | No - `sell_product` redirects crops with `VALIDATION_ERROR` | Yes - `sell_spot` is Evening-only; contract ids hidden after signing | Generic job only | Guided cannot turn a harvest into cash |
| Haul / delivery / elevator slots | No | Yes | No | No freight or slot preview |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- The Guided loop cannot complete a sale. `sell_product` on a harvested crop is redirected to the crop-sale tools (`markets.ts:887-913`), but Guided has no `sell_spot`, `settle_elevator`, contract or haul action.
- `store_grain` requires `lotId` and `structureId`; neither inventory lots nor storage structures are in `TurnContext`, so the fields are omitted or blocked (`schema-form.tsx:378`, `tool-schema.ts:63-73`). Drying and storage capacity therefore have no UI path.
- No work-order lifecycle in Guided beyond the single `till` action; pause/resume/cancel/reorder and resume conditions are Manual-only.
- The Shop dialog is unreachable, so seed and input product ids must be typed from memory; there is no variety selector.
- No storage, elevator-slot, moisture or drying readout in the HUD; harvest results are only in the journal/inbox.
- No seed, ruleset or opening-scenario choice, so a fixed-seed rotation cannot be reproduced.

## Recommended UX
- Add Guided Evening actions: **Sell harvest (spot)**, **Settle elevator**, **Marketing contract**, **Haul load**, and **Store grain**, with phase gating shown on the button.
- Add an inventory-lot picker and storage/bin picker to `TurnContext`, and show bin capacity, moisture and drying queue in a Storage card.
- Add a work-order tray to Guided with activate/pause/resume/cancel and the pause reason plus recovery tool.
- Wire the Shop and add a crop/variety selector for `order_input`.
- Show field growth stage, pending inputs, work windows and soil-test results on the field card.
- Add seed/opening-scenario fields to session creation.

## Priority
P1 - the sale gap and the storage block break the end of the core loop, even though the agronomy side is strong.

## Acceptance script
1. Start a fixed-seed 365-day crops-only session.
2. Order seed and fertilizer from the Shop; plant 40 acres of corn.
3. Spray, fertilize and scout; confirm each work order is created and activated.
4. Harvest; store the lot in a bin using pickers; confirm capacity and moisture.
5. In the Evening, sell spot and settle the elevator; confirm cash and receivables.
6. Sign a marketing contract and confirm it appears with its id.
7. Confirm the old Guided "Sell product" path now offers the correct crop-sale action instead of a redirect error.

## Core dependencies (out of scope)
- None: `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `store_grain`, `haul_load` and `schedule_delivery` are registered.
- The fixed-seed crops-only margin (CRO-01) and the `realism_v1`-only zone VRI path (CRO-03) live in `src/farmbench` and are not re-audited here.
