# Sale tool

## Scope

Is `sellFinishedGoodLot` exposed and reachable, and does a finished-good sale post to cash through the dispatcher?

## What works

`sellFinishedGoodLot` is a module-private helper in `src/farmbench/tools/registry/markets.ts:170-312`. It is not itself a registered tool, but it has a direct live caller chain through the public dispatcher:

1. `sell_product` (`src/farmbench/tools/registry/markets.ts:1372-1435`) checks `finishedGoodPriceCentsPerKg(product) !== undefined` at `:1387` and calls `sellFinishedGoodLot`.
2. `sellFinishedGoodLot` validates product, quantity, buyer standing (`buyerStandingBlock(state, 'elevator')`), contract review, selectable finished lots, lien release, the finished-good gate and provenance, then calls `sellSpotLot(..., priceCentsPerKg, ..., true, priceCentsPerKg)` and `recordBuyerSale(sale.state, 'elevator', sale.revenueCents)`.
3. `sellSpotLot` posts the cash/crop-sales ledger entry; `sellFinishedGoodLot` recomputes `finance.cashCents = accountBalanceCents(ledger, 'cash')`.

The parallel finished-good route is `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:499-1300`), which resolves `finishedPrice` at `:548`, gates with `finishedGoodSaleGate` at `:916`, and settles with `settledLotPriceCents`/`sellSpotLot` at `:1293-1395`. Both outlets are registered and admitted on seed 1 (probe `PROBE availability`).

Probe results on seed 1:

- `sell_product { product: 'processed_cheese', quantity: 11, priceCentsPerKg: 999999, priceCents: 999999, unitPriceCents: 999999, grade: 'florist_a' }` → `code: "OK"`, `priceCentsPerKg: 8500`, `revenueCents: 93500`, `cashDelta: 93500`, `ignoredArgs: ["priceCentsPerKg","priceCents","unitPriceCents","grade"]`, elevator standing 50 → 52, finished lots remaining 0 (`PROBE sell-product-in-date`).
- `sell_direct { channel: 'direct_csa', crop: 'processed_cheese', ... }` → `code: "OK"`, `priceCentsPerUnit: 9435`, `revenueCents: 20757`, `labourCents: 99`, `cashDelta: 20658` (`PROBE sell-direct-in-date`).
- The sale ledger reconciles with `finance.cashCents` (`accountBalanceCents`) in the probe; no receivable is created by `sell_product` (it is a cash sale).

## What is broken or missing

- **`sell_product` silently ignores a caller `lotId` for finished goods.** `sellFinishedGoodLot` filters only by `product` and selects the first lot with enough quantity (`markets.ts:195-210`); the `sell_product` branch reads only product and quantity (`:1387-1398`) and its `ignoredArgs` filter (`FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `grade`) does not include `lotId`. With multiple finished batches an agent cannot target a specific lot and is not told its argument was dropped. (`sell_direct` does resolve `lotId` correctly.)
- **`sell_product` returns a bare code on refusal.** `if (!sold.ok) return { state, code: sold.code, data: { product, quantity } }` (`markets.ts:1400-1402`). An `EXPIRED_PRODUCT` or `SALE_REQUIRES_LIEN_RELEASE` refusal carries no `reason` and no `enablingTool`, unlike `sell_direct`.
- **Traceability block is mislabelled.** `sellFinishedGoodLot` maps every non-withdrawal/non-expired block from `finishedGoodSaleGate` to `RESIDUE_REJECTED` (`markets.ts:255-264`), so a `TRACEABILITY_INCOMPLETE` refusal tells the agent it failed residue rather than that it needs `record_chain_audit`.
- **`sell_direct` advertises the wrong enabling tool for spoilage.** `market-channels.ts:922-928` maps `EXPIRED_PRODUCT` to `enablingTool: "get_food_safety_status"` (probe `expiredDirectData.enablingTool`), not `dispose_expired_finished_good`.
- **`sell_product` availability depends on value-added state.** With no livestock, `sell_product` appears only when processed inventory, a value-added line or a batch exists (`src/farmbench/tools/registry.ts:1096-1125`). That is correct for finished goods, but means an agent that just sold its last finished lot loses the tool until a new batch exists.

## Evidence

- Source: `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (line 170), `src/farmbench/tools/registry/markets.ts:1372-1402` (`sell_product`), `src/farmbench/tools/registry/market-channels.ts:548,916,1293-1395` (`sell_direct`), `src/farmbench/tools/registry.ts:1096-1125` (availability).
- Probe (`--seed 1`): `PROBE availability`, `PROBE sell-product-in-date`, `PROBE sell-direct-in-date`, `PROBE expired-path` in [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **works with defects** — the sale settles cash through the dispatcher at the register price; agent ergonomics (lot targeting, refusal reasons, wrong enabling tool) need fixes.

