# Stage 6 — Weaning

Surviving head must reach a saleable weight and condition for the sale gate. `lat.md/livestock-systems#Movement, processing, and reportables` and `lat.md/tool-catalog#Markets and logistics` describe sale paths; `lat.md/livestock-systems#Nutrition and growth` holds the growth curves with `weanWeightKg`.

## Intended behavior

A calf-crop farmer should wean surviving calves at a target weight/condition and route them through a sale gate that checks health/withdrawal and pays weaned-head revenue.

## What works now

- There is a functioning head-reduction and revenue chain. Probe on a fresh beef herd: `cull_livestock { count:2 }` returned `OK`, paid 216,970 cents (111,840 cents/head from the default cull value), removed 2 head and posted cash; `process_livestock { head:2 }` consumed head and minted a catalog-priced lot; `sell_product` settles lots at catalog prices with caller prices ignored (`src/farmbench/tools/livestock/registry-livestock-sales.ts:145`).
- Growth curves carry `weanWeightKg` for species (`src/farmbench/engine/livestock-growth.ts:43-115`) and `cullValueCents` discounts price by condition (`src/farmbench/engine/livestock-breeding.ts:78-98`, reached via `defaultCullPriceCentsPerHead` at `:136-155`).
- Sale gates are enforced: withdrawal/quarantine checks on sell/collect paths, and `send_to_processing` books a receivable collected 14 days later (`src/farmbench/tools/registry/markets.ts`, description at tool registration).
- Health/withdrawal status is published by `get_herd_status`, so the agent can see standstill and treatment state.

## What is broken or missing now

- **There is no wean action and no weaned-head state.** A repo-wide search for `wean` finds only genetics EPD trait names and growth-curve constants (`weanWeightKg`); no tool, handler or state field marks a calf as weaned. Head are generic and can be culled or processed at any age. (CW-02.)
- **No saleable-weight gate for calves.** `cullValueCents` uses `avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[species]` (600 kg for `beef_cow_calf`), so a newborn calf is valued as a 600 kg cow unless the herd has a weighed average. There is no minimum weaning weight or age check on the sale path.
- **Product-alias mismatch.** `process_livestock { productId:'beef-calf', head:2 }` silently produced a `cull-cow` lot of `quantity:1` (not 2) and `sell_product { product:'beef-calf' }` then returned `INSUFFICIENT_INVENTORY`. The agent cannot reliably route a weaned-calf lot through the advertised alias. (CW-12.)
- **`send_to_processing` reads `headCount`, not `head`.** Passing `head:2` returns `VALIDATION_ERROR {headCount:0}`; the schema lists both keys, so a native caller cannot tell which settles. (CW-13.)
- The sale chain is a cull/meat economy, not a weaned-calf premium; reproductive management has no dedicated revenue line.

## Exact fixes

1. Add a `wean_calves` action to `[[src/farmbench/tools/livestock/registry-livestock.ts]]` that splits surviving calves into a weaned cohort with `weanedDay`, `weanWeightKg` and a dedicated saleable product id (`weaned-calf`), gated on `weightAtAgeKg` and health.
2. Add a `weaned-calf` / `weaned-lamb` product to the catalog and a sale path in `[[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]]` that pays a weaned-head premium over cull value.
3. Fix `process_livestock` so a caller-supplied product id that is a known alias either produces that lot or returns a clear `PRODUCT_REDIRECT` code; make lot `quantity` equal `headCount`.
4. Normalize `head`/`headCount` for `send_to_processing` at the invoke boundary (extend `[[src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES]]`) and document the settled key in the tool schema.
