# Stage 2 — Ordering (v4, seed 1)

**Works.** `order_input` (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`) still prices seed through `src/farmbench/engine/input-market.ts#placeInputOrder`, charges a 10% deposit (`#seedOrderDepositCents`), applies filled-quantity bulk discounts, honours a forward `deliveryDay`, mints a named seed lot (`#mintOrderedSeedLot`), and surfaces the ETA. Partial fill via caller-supplied `supplierStockUnits` still works. Product, quantity, and timing arguments remain expressible.

**Broken.** Two v3 defects persist:
- F-03: the ETA-revision notice guard at `src/farmbench/tools/registry/inputs.ts:257-260` is `(asRecord(result.data)['rationingPct'] as number) > 0`, but the neutral no-shock value returned by `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct:131` is 100 — so the guard is always true and every unshocked order emits `INPUT_ETA_REVISED` (`inputs.ts:276`).
- F-01: at activation, `src/farmbench/tools/registry-work-order-planting.ts:477-522` uses real seed only when `matchingSeedQty >= seedUnits`; otherwise it charges `provisionalCropSeedCostCents` (`:504`) via `varietyFlatCost ?? provisionalSeedCost` (`:519-522`). No `INSUFFICIENT_INVENTORY` gate exists for the dispatcher path.

**Agent impact.** Deposits and timing are real, but buying early is not required to plant. Source-verified, runtime not re-probed for the ordering calls themselves (the get_input_market probe did run); no post-v3 fix touched this stage.
