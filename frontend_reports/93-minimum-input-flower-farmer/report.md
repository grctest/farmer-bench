# The minimum-input flower farmer (low-cost cut-stem min/max)

## Verdict
Playable with manual fallback: a shoestring flower season can be driven through Manual tool forms, but no screen shows input spend against grade/price outcome, and the no-cooler holding path is only a raw tool call.

## Player loop
Buy the cheapest eligible seed, direct-seed instead of buying plugs, deliberately skip fertilizer and spray work orders, scout and hand-weed, cut stems by hand, grade with little or no postharvest line, hold in minimal space, and sell lower-grade bunches cheap to florists and farm stands. The entire edge is cost minimization, so the player must be able to see that saved input spend is real and that the grade/price penalty is real, then compare the margin against a high-input baseline under the same seed.

## Required actions
- Orient: `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation`.
- Establish: `order_input` (cheapest seed), `plant_field` (direct seeding; suggested seed units from acres × seed rate).
- Tend deliberately lightly: `scout_field`; do **not** call `spray_field`/`fertilise_field` or their work orders.
- Cut and finish: `harvest_field`, `process_harvest_lot` (no line), `get_storage_status`, `manage_storage` action `hold_flowers`.
- Sell: `get_market_channels`, `get_market_standing`, `sell_direct`, `sell_product`.
- Compare: the `/compare` screen (two runs, NAV/cash series).

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Find cheapest seed | Partial — `order_input` form lists catalog products | Yes — `get_input_market` read, then `order_input` | Job only | No prices, no offer sorting, no cheapest-lot highlight; Shop seeds tab is unreachable |
| Direct seed | Yes — "Plant a crop" with suggested seed units | Yes | Job only | Plug/transplant alternatives are not distinguished, so "skip plugs" is implicit rather than a visible choice |
| Prep seedbed | Yes — till through `start_work_order` (`action-catalog.ts:52-61`) | Yes | Job only | No cost preview for tillage, so "skip tillage" cannot be weighed either |
| Withhold inputs | Yes — simply do not press Spray/Fertilize | Yes | Job only | Suggestions and objectives never acknowledge a deliberate low-input plan; no input-spend ledger |
| Scout / hand weed | Yes — "Scout a field" | Yes | Job only | No pest/weed pressure trend to show what withholding costs |
| Hand cut | Yes — "Harvest a field" | Yes | Job only | No per-cut labour cost or fatigue display |
| Lean grading | None | Yes — `process_harvest_lot` without a line | Job only | No grade or shelf-life readout; lot id is free text |
| Frugal holding | None | Yes — `manage_storage` `hold_flowers` | Job only | No cooler/no-cooler comparison; `holdingMode` is not set by the handler (core MI-05) |
| Low-price direct sale | None — Guided "Sell product" is `sell_product` only | Yes — `sell_direct` | Job only | No channel price comparison, standing, or capacity |
| Margin comparison | No | Partial — `/compare` shows NAV/cash for two runs | Job output | No input-spend, grade, or spoilage breakdown; cannot attribute margin to the low-input choice |

## Critical gaps
1. **No cost-versus-outcome surface.** Nothing in Guided or Manual shows input spend, labour, cooling, spoilage, and revenue side by side, so the min/max hypothesis cannot be evaluated in-game.
2. **No grade or shelf-life visibility.** After a lean `process_harvest_lot` the player cannot see whether the lot was downgraded or how long it will hold; shelf life only appears in raw tool output.
3. **The seed purchase path is blind.** The Shop is unreachable (`GameScreen.tsx:112`, `:760`), and the Guided order form has no price or offer data even though `context.products` lists products.
4. **Lot ids are hidden.** Inventory is aggregated by product+unit (`observation.ts:103-138`), so every process/hold/sell step in Manual needs an id copied from a result message.
5. **No low-input plan or preset.** The plan queue can batch calls (`plan.ts:97`), but there is no way to save a repeated "scout → harvest → process → hold → sell" chore sequence, and no scenario selector at session creation.

## Recommended UX
- Add a **Margin board** card: seed, inputs, labour, cooling, spoilage, and revenue columns, with a "this run vs baseline" toggle. Feed it from the ledger/observation already returned to the client.
- Show **grade, stem count, shelf life, and estimated value** on every flower lot row, and add a flower lot picker instead of free-text ids.
- Extend the Guided catalog with the existing flower finish/sale tools: Grade & bunch, Hold flowers, Sell to florist, Cull.
- Populate the **Shop seeds tab** with price/unit/stock and a "cheapest eligible" sort; add the missing Shop trigger button.
- Make suggestions honest about withholding: "Skipping spray saves $X; pest pressure is Y" rather than silently omitting the chore.
- Add an **input-spend comparison** in CompareScreen or a run report view so two runs under the same seed can be compared by cost category, not just NAV.

## Priority
- **P1:** grade/shelf-life/lot visibility and the direct-sale path; the player cannot validate the strategy without them.
- **P1:** seed price/offer table and Shop trigger.
- **P2:** margin board, low-input plan presets, cost-category comparison.

## Acceptance script
1. Start a 365-day farm in Guided Farm. Confirm no Shop button is present.
2. Place a seed order with "Order supplies"; confirm the product list shows names/ids but no price.
3. Plant the flower crop, then deliberately skip Spray and Fertilize for the season while scouting and advancing phases.
4. Harvest. Confirm the result appears, but no grade or shelf-life is shown in the HUD/Holdings.
5. In Manual mode, run `process_harvest_lot` with the harvested lot id and no postharvest line; confirm a result but no grade readout.
6. Run `manage_storage` with `action=hold_flowers`; confirm the tool accepts or rejects the lot and returns shelf-life data only in the raw result.
7. Run `sell_direct` on the lot; confirm cash posts and the lot is consumed.
8. Open `/compare` with this run and a higher-input run. Confirm only NAV/cash series are shown; no input or grade breakdown exists.
9. Confirm Guided Farm never offered a flower finish/hold/direct-sale action.

## Core dependencies (out of scope)
- **MI-05 (half open):** no-cooler decay is modelled, but `holdFlowers` never sets `holdingMode`, so the lean holding path is incomplete in `src/farmbench/tools/registry/storage.ts`.
- **AUD-02:** no flower branch in `floweringHeatGroup`/`FLOWERING_HEAT_RULES`; low-input grade cannot be calibrated by the heat rule.
- If the catalog lacks a genuinely cheap flower variety or a low-end price band, that is catalog content in `src/farmbench`, not a UI fix.
