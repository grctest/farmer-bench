# The cut-flower farmer (annual repeat-cut bunch enterprise)

## Verdict
Playable with manual fallback: Guided Farm covers only the generic crop verbs (plant, scout, spray, irrigate, harvest, inventory), while the flower-specific half of the loop — repeat-cut bunches, grading/cooling, and florist direct sales — exists only as Manual tool forms with free-text lot ids.

## Player loop
Buy flower seed or plugs, establish a stand, tend it through the `flowering` stage, take several cuts from the same stand, grade and bunch stems, hold them in a cooler, and sell bunches direct to florists and flower shops. Repeat the cut cycle, watch shelf life and spoilage, and reconcile seed, hand labour, cooling, and bunch revenue into cash, inventory, and NAV.

## Required actions
- Orient: `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation`.
- Establish: `order_input`, optional `raise_transplants`/`plant_transplants`, `plant_field`.
- Tend: `scout_field`, `spray_field`, `irrigate_field`, optional `manage_greenhouse`/`release_beneficials`.
- Cut and finish: `harvest_field` (repeat cuts), `build_postharvest_line`, `process_harvest_lot`, `manage_storage` action `hold_flowers`.
- Sell: `get_market_channels`, `get_market_standing`, `sell_direct` (florist/cull channels), `sell_product`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Plant flower crop | Yes — "Plant a crop", crop select is fed by `context.crops`, including flower ids | Yes | Job only | No plugs/transplant flow; seed units suggested from acres × seed rate, but no variety or bloom-window info |
| Prep seedbed | Yes — "Prep a field (till)" calls `start_work_order` with `operation: till` (`action-catalog.ts:52-61`) | Yes | Job only | No implement choice, fuel/labour preview, or zone scope |
| Tend stand | Yes — scout/spray/irrigate/fertilise | Yes | Job only | No flowering-stage, heat-group, or quality panel; no beneficials action |
| First cut | Yes — "Harvest a field" | Yes | Job only | No indication that this is a repeat-cut stand; no cut number or regrowth feedback |
| Repeat cuts | Partial — same button again | Yes | Job only | Nothing surfaces cut count, per-cut labour, or stand remaining life |
| Grade / bunch | None | Yes — `process_harvest_lot`; `build_postharvest_line` | Job only | Lot id is free text; product picker lists catalog products, not held lots |
| Cool / hold | None | Yes — `manage_storage` action `hold_flowers` | Job only | No cooler card, no capacity, no shelf-life countdown; `structureId` and `lotId` typed by hand |
| Florist sale | None — Guided "Sell product" maps to `sell_product` only (`action-catalog.ts:310`) | Yes — `sell_direct` with channel | Job only | No channel capacity/standing view; no florist sale shortcut; cull outlet hidden |
| Inventory | Yes — `get_inventory` | Yes | Job only | Inventory is aggregated by product+unit; lot ids are dropped (`observation.ts:103-138`) |
| Shop (seed/inputs) | Unreachable | Unreachable | n/a | `ShopDialog` is rendered but `setShopOpen(true)` is never called anywhere (`GameScreen.tsx:112`, `:760-769`) |
| Profit | HUD cash/debt/NAV | Cash/debt/NAV badges | Job output | No flower enterprise line or per-cut margin |

## Critical gaps
1. **The flower verbs are missing from Guided Farm.** The catalog has no grade/bunch, hold/cool, florist-direct, cull, market-channel, or postharvest action (`action-catalog.ts:41-337`). A cut-flower player hits a wall after harvest.
2. **Lot identity never reaches the player.** `buildTurnContext` aggregates inventory to product+unit and keeps only a `lots` count (`observation.ts:103-138`); `TurnContext` has no lot list (`protocol.ts:640-663`); and no `lotId` entity picker exists (`PlayScreen.tsx:239-274`). Every lot-consuming action (`process_harvest_lot`, `hold_flowers`, `sell_direct`) requires copying an id out of a result message.
3. **The shop cannot be opened.** The seeds/inputs/animals/equipment/people dialog is dead UI; there is no trigger button, and the dialog itself shows no prices or stock for seeds (`shop-dialog.tsx:53-73`).
4. **No market or cooler visibility.** Channel capacity, buyer standing, cooler capacity, shelf life, and spoilage are only visible by running read-only tools in Manual and reading the Inbox.
5. **Repeat-cut feedback is absent.** The harvest flow looks identical for a terminating grain harvest and a flower cut; nothing shows cut count, regrowth, or per-cut labour.
6. **No scenario selector.** A flower-farm opening cannot be chosen at session creation (`protocol.ts:516-531`).

## Recommended UX
- Add a **Flower stand** card for the selected field: stage, `flowering` flag, cuts taken, grade, vase life remaining, and a "Take another cut" button that calls `harvest_field`.
- Add flower chore buttons to the Guided catalog backed by existing tools: Grade & bunch (`process_harvest_lot`), Hold in cooler (`manage_storage` `hold_flowers`), Sell to florist (`sell_direct`), Cull stems (cull channel).
- Add a **Cooler / postharvest** card listing graded lots (lot id, grade, stems/bunches, days of shelf life left, value), line capacity, and process/hold/sell/cull buttons.
- Add a **Flower market desk**: channel rows for florist direct and cull with capacity remaining, standing block, and last price, plus a one-click sale.
- Expose individual inventory lots (id, product, unit, quantity, grade, shelf life) in `TurnContext` and wire `lotId`/`structureId` entity pickers.
- Put a **Shop** button in the Guided HUD and populate the seeds tab with price, unit, and stock.
- Add flower-aware suggestions ("stand ready for a second cut", "graded lot expires in N days") and a flower filter in the journal.

## Priority
- **P0:** lot ids exposed + florist-direct sale + at least harvest/grade/hold/sell as Guided chores. The persona cannot complete one sale cycle without them.
- **P1:** cooler card, market desk, shop trigger, repeat-cut feedback.
- **P2:** flower enterprise P&L, cut-cost breakdown, variety/bloom planning.

## Acceptance script
1. Open `/game`, start a 365-day farm. Plant a flower crop through "Plant a crop"; confirm the crop appears in the select because `context.crops` carries it.
2. Advance to the `flowering` stage and harvest the field. Confirm the result appears in "Last turn" and the journal, and note that no cut count is shown.
3. Try to repeat the cut later. Confirm the same button works but gives no repeat-cut context.
4. Inspect Holdings → Inventory. Confirm only product/unit/quantity/lot-count rows are visible, with no lot ids.
5. Open Manual mode (`/play`), run `process_harvest_lot`, and type the lot id from step 2 by hand. Confirm the field is free text.
6. Run `manage_storage` with `action=hold_flowers`, a lot id, and a structure id. Confirm the cooler result and shelf life appear only in the tool result.
7. Run `get_market_channels`, then `sell_direct` with the florist channel and the lot id. Confirm cash posts once and the lot is consumed.
8. Verify Guided Farm offers no equivalent for steps 5–7 and that the Shop dialog cannot be opened.

## Core dependencies (out of scope)
- **AUD-02:** `floweringHeatGroup`/`FLOWERING_HEAT_RULES` have no flower branch, so hot bloom never reaches grade through the calibrated rule. Needs a core change in `src/farmbench/engine/crop-zones.ts`.
- **FF-05:** no separate flower NAV line; flower inventory and cooler capital are not isolated in scoring.
- Any missing bunch-grade table or cooler NAV bucket must be confirmed at its core owner; the frontend can only display what the engine exposes.
