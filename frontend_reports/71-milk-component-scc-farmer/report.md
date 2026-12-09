# The milk-component and SCC farmer

## Verdict

Playable with manual fallback - every dairy-quality tool exists in the live session tool surface, but Guided Farm has no dairy, SCC, component or tank actions and its milk-collection shortcut cannot pass `product`/`unit`, so the quality loop has to be driven from the Manual tool browser.

## Player loop

Milk the dairy herd each day, watch the bulk tank and SCC, run component/SCC tests, treat mastitis and respect the withdrawal, dry cows off on time, and sell component-priced milk. Repeat for 365 days while keeping the tank inside the safe band and SCC inside the premium gates; success is realized milk price and NAV, not just volume.

## Required actions

- `manage_dairy action=get_dairy_status` (tank temperature, cooler capacity, dump share, bound tank)
- `manage_dairy action=bind_tank|service_cooler|cool_tank` (`machine_id` for bind)
- `manage_dairy action=treat_mastitis` and/or `manage_livestock action=treat`
- `milk_test` (per-cow fat/protein/SCC/residue plus tank aggregate)
- `schedule_health_programme kind=scc`, then `run_herd_diagnostic kind=scc`
- `manage_livestock action=collect product=milk unit=kg`
- `sell_product product=milk`
- `get_herd_status`, `get_welfare_report`, dry-off/lactation reads
- Enabling capital: `buy_machine` (milking_parlor, bulk_tank), `buy_automation` (robotic milker), `repair_machine`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Dairy status (tank, SCC, dump share) | No | Yes, `manage_dairy` schema form | Automated | No dairy card; output lands only in the inbox as text |
| Bind tank / service cooler / cool tank | No | Yes, `machine_id` under "More options" | Automated | No tank gauge or one-click emergency cool action |
| Milk test (components, SCC) | No | Yes, `milk_test` with herd picker | Automated | No component/SCC readout panel or trend |
| Schedule + run SCC diagnostic | Partial - `run_herd_diagnostic` button exists | Yes | Automated | Guided dialog renders no `kind`, so the call fails with `UNKNOWN_TASK` |
| Treat mastitis / withdrawal | Partial - generic `treat` | Yes | Automated | No mastitis case list, withdrawal clock or milk-dump warning |
| Collect milk (kg) | Partial - `collect` button exists | Yes | Automated | `action-catalog.ts` passes only `action=collect` + herd; `manage_livestock` fallback schema has no required keys, so `product`/`unit` never render and the handler returns `UNKNOWN_ID` |
| Sell milk | Partial - `sell_product` button exists | Yes | Automated | Same problem: no `product`/`quantity` inputs are rendered |
| Dry-off / lactation timing | No | Read-only via dairy status | Automated | No Guided dry-off control or economics readout |
| Buy parlor / tank / robot | No | Yes | Automated | `buy_machine` uses a fallback schema with no required keys, so the Guided button opens an empty form |
| Herd status | Yes | Yes | Automated | Herd tiles show only species and head; tank temp and SCC exist in the observation but are not rendered |

## Critical gaps

- The Guided catalog (`src/_astro/src/game/action-catalog.ts`) has no `manage_dairy`, `milk_test`, `schedule_health_programme` or welfare entry. Its only dairy-adjacent chores are generic feed/water/treat/collect/herd-status/herd-diagnostic.
- Guided Farm passes only required schema fields plus a small hardcoded extra list (`deriveInputs`, action-catalog.ts:576). Because `manage_livestock` has no required keys and `sell_product` has no required keys, the feed, collect, treat and sell dialogs submit almost empty argument sets; milk collection fails at `collectLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:1174`) before any tank or SCC logic runs.
- The herd model already carries `tankTempC` and `scc` (`src/farmbench/engine/observe.ts` `HerdObservation`), but neither `FarmBoard` nor `SelectedEntity` nor the journal renders them; the player cannot see a warming tank without manually invoking `manage_dairy action=get_dairy_status`.
- `inventoryLotId` and `animalIds` are free-text inputs: `PlayScreen` only builds pickers for field, herd, work order, machine, worker, housing, crop and product ids, and `HoldingsCard` aggregates inventory by product, so individual lot ids are not discoverable.
- In Guided Farm the Alerts tab is text-only (`journal-panel.tsx` `AlertsTab`); the enabling tool chip that Manual shows in `AlertList` is absent, so a tank-temperature alert cannot route to `manage_dairy`.
- The Shop dialog is mounted in `GameScreen.tsx` but no control calls `setShopOpen(true)`; its tabs are unreachable.
- Neither human session form exposes a seed (`GameScreen.tsx`, `PlayScreen.tsx` send only `blindSeed`), so a fixed-seed 365-day dairy-quality run cannot be reproduced from the UI.
- The AI cockpit can launch a model run but cannot be given the persona, opening scenario or strategy; it is generic automation, not automation of this strategy.

## Recommended UX

- Add a Dairy verb group to Guided Farm: Check dairy status, Cool tank, Service cooler, Bind tank (machine select), Treat mastitis, Milk test, Schedule SCC test (`kind` select), Run SCC diagnostic, Dry off.
- Give the collect action a product select (species outputs, prefiltered to milk/kg for dairy) and unit, and prefill it from the selected herd; do the same for `sell_product`.
- Add a Milk-quality card: tank temperature vs safe maximum, SCC band, withdrawal days, dump share, cooler capacity, and the next enabling action.
- Show tank/SCC/withdrawal badges on herd tiles and in `SelectedEntity`; they are already in the context payload.
- Add an inventory-lot picker (and expose lot-level inventory in `TurnContext`) for feed and mineral calls.
- Make Guided alert rows open the enabling action, and wire a Shop trigger.
- Add a seed field and scenario note to both human session forms.

## Priority

P1: dairy Guided actions, working collect/sell arguments, and the milk-quality card. P2: herd badges, lot picker and alert routing. P3: Shop trigger and seed input.

## Acceptance script

1. Open `/game`, start a 365-day farm, and buy/hold a dairy herd with a milking parlor and bulk tank.
2. From Manual, run `manage_dairy action=get_dairy_status`; confirm tank temperature, cooler capacity and dump share appear in the inbox.
3. From Manual, run `milk_test` on the herd; confirm fat, protein and SCC are reported.
4. Try Guided "Collect products" on the dairy herd; confirm it fails because no product/unit is offered. Repeat from Manual with `product=milk`, `unit=kg`; confirm a milk lot appears in inventory.
5. Try Guided "Run a herd diagnostic"; confirm no `kind` field is offered. Repeat from Manual with `kind=scc`; confirm a result is recorded.
6. Warm the tank (advance a hot phase), confirm the alert appears; verify Guided cannot open the enabling action, while Manual's alert chip opens `manage_dairy`.
7. Sell milk from Manual and confirm cash increases in the header.

## Core dependencies (out of scope)

- MC-01 remains open: the sale path clamps tank temperature with `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)`, making the sale-gate `TEMPERATURE` block unreachable; `headWeightedTankTempC` exists but has no live caller. No frontend change can make warm milk fail the gate.
- Bulk-tank/parlor/robotic-milker prerequisites are engine rules; the UI can only surface them.
- Fixed-seed reproducibility is limited by the session API/UI seed surface, not by the simulation.
