# Stage 4 — Sale tool

The persona calls `sellFinishedGoodLot`, but that symbol is a **private helper**, not a public tool: it is `function sellFinishedGoodLot` (not exported) at `src/farmbench/tools/registry/markets.ts:95`. The public surface is `sell_product` (which routes finished goods to it) and `sell_direct`. Both are registered, phase-gated to interactive phases, schema-exposed and settled through `sellSpotLot`. The substantive sale mechanics are reachable and real; the naming mismatch and a provenance gap at settlement are the only caveats.

## What works

- `marketsToolEntries` includes `sell_product` (`markets.ts:1033-1078`, phase `M/A/E`) and `marketChannelsToolEntries` includes `sell_direct` (`market-channels.ts:208-642`, phase `M/A/E`); both groups are assembled in `src/farmbench/tools/registry.ts:143,145`. [[lat.md/tool-catalog#Markets and logistics]] [[lat.md/tool-domains#Registry groups]]
- Routing: `sell_product` calls `finishedGoodPriceCentsPerKg(product)` at `markets.ts:1048` and, when defined, calls `sellFinishedGoodLot` at `:1054-1059`; crop products get an explicit `redirect:['sell_spot','settle_elevator']` at `:1095-1104` instead of an opaque failure. `sell_direct` accepts a finished good on any `direct` channel (`market-channels.ts:241-270`) and settles it at `:495-559`.
- `sellFinishedGoodLot` finds a positive-quantity lot of the exact product (`markets.ts:116-121`), checks the spoiled flag (`:122-125`), and calls `sellSpotLot` with the engine quote, zero drying fee and the full paid quantity (`:126-136`). It recomputes `finance.cashCents` from the ledger (`:137-146`).
- `sellSpotLot` validates the lot, computes `grossRevenueCents = paidQuantity × priceCentsPerUnit` (`src/farmbench/engine/markets.ts:419`), reduces inventory quantity and value proportionally (`:432-444`), and posts balanced `cash`/`crop_sales` entries, including a `cash` debit to the ledger (`:445-484`). [[lat.md/events-markets#Markets and prices]]
- Fallback schemas expose the handler arguments: `sell_product` has `product`, `quantity`, `qty`; `sell_direct` has `crop`, `channel`, `quantity` (`src/farmbench/tools/input-schema-fallbacks.json`), with `priceCents`-style keys merged globally (`input-schema-fallbacks.ts:329-330,376-380`). [[lat.md/tool-domains#Schema fallbacks]]
- Seed-1 probe: `sell_product {product:'processed_cheese', quantity:5}` returned `OK`, cash +42,500c, lot quantity 11→6 and lot value 93,500c→51,000c; the `crop_sales` ledger entry balances the cash debit.

## What is broken or missing for an AI agent

- **F-07 — the symbol in the prompt is not invokable.** `sellFinishedGoodLot` is module-private (`markets.ts:95`, no `export`, not in any `OrderedToolDefinition` array), so an agent that tries to call a tool by that name gets `UNKNOWN_TOOL`. Reachability exists only through `sell_product` and `sell_direct`; the docs already describe those names, but the prompt's persona does not.
- **F-05 — no provenance check at settlement.** `finishedGoodPriceCentsPerKg` prices purely off the `processed_` prefix (`value-added-processing.ts:133-141`), and the spoilage check only matches `batches[].outputLotId` (`markets.ts:122-125`). A lot whose `productId` merely starts with `processed_` and has no matching batch would settle at the published price with **no** spoilage gate. No current public tool mints such a lot (the only `processed_` mint is `processValueAddedBatch` at `value-added-processing.ts:461`), so this is a defense-in-depth finding rather than an observed exploit.
- **F-08 — no buyer standing on the `sell_product` path.** `sellFinishedGoodLot` never calls `recordSaleReputation`, though `markets.ts:58` imports it for the spot path (`:539`). Only `sell_direct` updates `counterpartyStanding` for finished goods (`market-channels.ts:588-612`). An agent using the prompt's route gets cash but no buyer-reputation progress.
- Value-added sale is a direct mutation, not a work order: there is no `createWorkOrder`/`activate_work_order` seam for processing or sale, so no crew/machine binding or scheduler gate applies (contrast [[lat.md/tool-domains#Work-order tools]]). Labour is charged as cash cost only (`value-added-processing.ts:389-393,431-452`).

## How to fix

1. Either export `sellFinishedGoodLot` as a thin public tool (`name:'sell_finished_good_lot'`) or correct the persona/docs to name `sell_product` explicitly; do not leave a private symbol as the advertised entry point.
2. At settlement, require a matching non-spoiled `state.extendedSystems.valueAdded.batches[].outputLotId` before applying `finishedGoodPriceCentsPerKg`; reject unmatched `processed_*` lots with `UNKNOWN_LOT` (F-05).
3. Call `recordSaleReputation(state, COUNTERPARTY..., revenueCents)` in the finished-good branch (F-08), or route it through the same helper `sell_spot` uses.
4. Document that processing/sale bypass work orders, or add an optional work-order wrapper if crew capacity should constrain the line.

## Evidence

Source-verified: `src/farmbench/tools/registry/markets.ts:58,95-151,1033-1104`; `src/farmbench/tools/registry/market-channels.ts:208-270,495-559,588-612`; `src/farmbench/tools/registry.ts:143,145`; `src/farmbench/engine/markets.ts:419,432-484`; `src/farmbench/engine/value-added-processing.ts:133-141,389-393,431-452,461`; `src/farmbench/tools/input-schema-fallbacks.json` (`sell_product`, `sell_direct` keys). `--seed 1` probe: sale `OK`, +42,500c cash, caller price 1c ignored, inventory decremented. Probe availability caveat: see F-10.
