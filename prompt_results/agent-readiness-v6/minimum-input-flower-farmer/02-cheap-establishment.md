# Stage 2 - Cheap establishment

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Seed orders price from engine state and charge a non-refundable deposit | source-verified | `src/farmbench/engine/input-market.ts#placeInputOrder`, `#seedOrderDepositCents`, `#SEED_ORDER_DEPOSIT_PCT` (0.1) | Deposit is 10% of a seed order total, min 1 cent; 0 for non-seed |
| Supplier fill can be partial / stock-out | source-verified | `src/farmbench/engine/input-market.ts#supplierOrderFill` | Returns `OK`/`PARTIAL_FILL`/`STOCK_OUT` from stock x availability |
| Seed purchase is gated on real inventory at planting | source-verified | `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` | `INSUFFICIENT_INVENTORY` with `enablingTool: order_input` |
| Seed consumed once per work order | source-verified | `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` | Persisted work-order id prevents double consumption |
| Planting tool validates variety and routes to work order | source-verified | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | Present |
| Direct seeding rate conversion | source-verified | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`; `src/farmbench/catalog/data/crops/cut_flowers.json` (`45000 seeds/ac`) | Seeds/ac is the published flower rate |
| Direct seeding is a real path (no plug required) | source-verified | `src/farmbench/catalog/data/products/seed.json` (`seed-cut_flowers` and `plug-cut_flowers` are separate products); `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | Seed is a normal input; plugs are an alternative, not a prerequisite |
| Plant completion settles stand | source-verified | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | Creates the stand with cutting plan |

## Trace

- Public tool/action and schema: `order_input` (product/quantity), `plant_field` (crop, field, seed rate) via `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `create_work_order` plant variant.
- Registration and availability predicate: `inputsToolEntries` and `fieldWorkToolEntries`; plant requires an idle field and season window.
- Handler: `placeInputOrder`; planting work-order handler.
- Engine mutation: input market stock/in-transit/cash; then seed inventory consumption and stand creation.
- Scheduler/Night caller: seed expense posts once when a queued plant order first binds (`src/farmbench/engine/scheduler/index.ts#runScheduler`).
- Persisted state and invariants: `inputMarketSeedConsumption.workOrderIds`; stand fields validated by `assertStateInvariants`.
- Observation/alert: `SEED_INVENTORY_SHORTAGE` alert per active plant order (`src/farmbench/engine/input-market.ts#inputMarketObservation`).
- Ledger/NAV settlement: `order_input` debits inputs/credits cash; seed expense posts at bind.
- Repeatability: a second order/plant works; the consumed-id list makes replays safe.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes (handler -> completion). Effective: yes (stand exists, seed deducted). Observable: shortage alert names the fix. Settled: posts once. Repeatable: yes.

Stage verdict: fully functional (source-verified). No flower-specific establishment defect found; the seed is `estimate`/`low` provenance, i.e. provisional magnitudes.
