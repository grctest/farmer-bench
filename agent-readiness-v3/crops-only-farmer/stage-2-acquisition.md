# Stage 2 — Acquisition

## Intended behavior

The crops agent orders seed, fertilizer, lime, and crop protection, waits for delivery, and checks `pendingInputs` so it does not plant before seed arrives. `lat.md/machinery-labor#Inputs and upkeep` says input prices respond to macro signals, supplier shocks, and bulk purchasing (`input-market.ts#macroAdjustedUnitPriceCents`, `#supplierOrderFill`). `lat.md/events-markets#Supply shocks and competitors` describes rationing, and `lat.md/tools#Observations` defines `pendingInputs` as paid-but-undelivered orders with their due day.

## What works now

Seed-1 probe confirmed:

- `order_input({product:'seed-corn_early', quantity:20, unit:'seeds'})` and `order_input({product:'fertilizer-n', quantity:100, unit:'lb'})` both returned `OK` with purchase orders `PO-000002`/`PO-000003`, scheduled deliveries (`dueDay:2`), inventory lots, and seed-lot provenance. The input argument is `product` (or `item`), not `productId` (`src/farmbench/tools/registry/inputs.ts:38`); passing `productId` returns `UNKNOWN_ID`.
- `get_observation` listed both orders in `pendingInputs` with quantity and due day (`observe.ts:740`), and the ETA notices were `NOTICE-INPUT-ETA-0-1` and `NOTICE-INPUT-ETA-0-1-2` — deduplicated by `src/farmbench/core/ids.ts#uniqueNoticeId` applied at `inputs.ts:269-270`.
- Two same-day orders plus `end_phase` succeeded; no invariant crash. **F-02 is FIXED** (v1 critical duplicate-notice-id crash is gone).
- `get_elevator_slots` and bulk/ETA behaviour remain reachable (`lat.md/land-water`, `logistics.ts`).

## What is broken or missing now

- **F-11 (Medium-High, still-open):** the advertised `get_input_market` view does not expose catalog prices/suppliers/stock (see stage 1); the agent must know catalog product ids out of band to order correctly.
- **F-10 (High → FIXED at sale time, residual here):** the ETA notices tell the agent *when* seed/fertilizer arrive, but no tool surfaces predicted harvest moisture or drying needs at ordering time; a crops agent cannot pre-plan dryer/freight capacity during acquisition.
- Supplier shocks are wired (`supply-shocks.ts`, `input-market.ts#supplierOrderFill`) but, after **F-15 FIXED**, only in `realism_v1`: `src/farmbench/engine/systems.ts#catalogSystemOptions:68-77` returns `{}` for standard runs, so a standard crops season sees no supplier-shock system. This is intentional comparability behaviour, not a defect for this persona.

## Exact fixes

1. Close F-11 as in stage 1 so acquisition is discoverable from the public surface (`get_input_market` backed by `catalog.products`).
2. Add a doc/example in `get_crop_guide` or `get_input_market` output naming the correct `order_input` argument (`product`/`item`) and linking seed product ids (`seed-corn_early`, `seed-soybean`, `fertilizer-n`, `lime`), reducing `UNKNOWN_ID` dead-ends for a text-only agent.
3. For F-10 residual, surface a first-order drying/freight planning hint (predicted harvest moisture band) in the acquisition-stage observation.
