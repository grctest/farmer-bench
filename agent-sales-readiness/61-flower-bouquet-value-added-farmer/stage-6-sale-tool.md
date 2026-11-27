# Stage 6 — Sale tool

`sellFinishedGoodLot` must be exposed, reachable and posted to cash through the dispatcher, with `finishedGoodSaleGate` enforced on the live path. The tool is live and gated; the flower product id is unknown and the price cap is bypassed.

## What works

- `sellFinishedGoodLot` (`tools/registry/markets.ts:104-203`) is called from the `markets` tool entry at `:660`, so the dispatcher route is real. It resolves the engine price (`:123`), checks standing (`buyerStandingBlock`, `:130-131`), inventory (`:132-137`), lien (`:138-141`), spoilage (`:143-146`), lineage (`:147-167`) and `finishedGoodSaleGate` (`:169-178`) before posting.
- `sellSpotLot` (`:179-189`) posts a balanced ledger and debits the lot; `recordBuyerSale` (`:190-194`) moves reputation through `buyer-standing.ts:138-144`.
- `finishedGoodSaleGate` is also enforced on the direct outlet (`market-channels.ts:532-545`) and on the nightly processing check (`market-system.ts:1149`), so the gate is not a single-path decoration.
- Caller price aliases are collected into `ignoredArgs` and returned with the result (`:669-681`).

## What is broken or missing for an AI agent

- **Unknown product:** `processed_bouquet`/`processed_wreath` fail `finishedGoodPriceCentsPerKg` (`:123-126`), so the tool never reaches the ledger for a flower lot.
- **No settled-lot cap:** the handler passes `priceCentsPerKg` straight into `sellSpotLot` (`:179-189`); `settledLotPriceCents` (`market-sale-paths.ts:123-208`) is not called, so a finished lot's booked value and grade never constrain the payable price. The agent cannot verify that a lower-grade bouquet pays less.
- `buyerStandingBlock` is checked against the generic `'elevator'` buyer (`markets.ts:130`), not a florist buyer; a future bouquet sale would inherit elevator standing.
- The result code mapping for `finishedGoodSaleGate` collapses `TRACEABILITY_INCOMPLETE` to `RESIDUE_REJECTED` (`markets.ts:171-177`), which misnames a lineage failure as a residue failure.

## How to fix

1. Add the flower product ids to `PROCESSING_LINES` so `:123` resolves (stage 2 fix).
2. Insert `settledLotPriceCents` at `markets.ts:179` using the finished lot's `grade`, `valueCents` and `quantity`; treat the register price as `marketPriceCentsPerUnit` so it is a ceiling.
3. Map `TRACEABILITY_INCOMPLETE` to its own result code at `:171-177` and resolve standing against a named finished-good buyer.

## Evidence

- `src/farmbench/tools/registry/markets.ts:104-203,660,669-681`; `engine/value-added-processing.ts:145-153,342-376`; `engine/market-sale-paths.ts:123-208`; `engine/buyer-standing.ts:138-144`; `engine/market-system.ts:1149`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (and seed 3), then `invokeTool('sell_finished_good', { product: 'processed_wreath', quantity: 5, priceCentsPerKg: 999999 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `UNKNOWN_PRODUCT`, cash unchanged. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
