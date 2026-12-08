# Verification — warehouse receipt

## Fixed evidence setup
- Seed: `42`
- Ruleset: current ruleset
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed** (no dispatcher probe authorized; no tests run)

## What was verified (source-verified)
- Registry: `record_warehouse_receipt` (`finance-credit.ts:1292`), `pledge_collateral` (`:747`), `release_lien` (`:863`), `pay_off_lien` (`:955`), aliases (`:1339`, `:1351`); all reach `TOOL_REGISTRY` through `financeCreditToolEntries` → `guardedFinanceCreditToolEntries` (`registry/finance.ts:288-309`, `:560`).
- Schema admission: `lotId`/`lot_id` (`input-schema-fallbacks.ts:794-795`), `collateralId`/`collateral_id` (`:656-657`).
- Receipt record and idempotency: `lender.ts:169-189`.
- Receipted-only collateral: `lender.ts:233-305`.
- Advance rate single source: `credit.ts:832` → `lender.ts:48`.
- Pledge idempotency and receipt requirement: `lender.ts:640-651`, `:709-743`; handler `finance-credit.ts:753-857`.
- Payoff/release gating: `lender.ts:683-706`, `:767-792`; handler `finance-credit.ts:869-1064`.
- Sale guard at spot/elevator/forward/market-system: `lender.ts:815-867`; `markets-tool-sell-spot.ts:216-246`; `logistics.ts:1448`; `marketing-contracts.ts:1129`; `market-system.ts:1425`.
- Observation: `finance.ts:1372-1389`; `observe.ts:2866-2911`.
- Borrow headroom uses pledged collateral: `finance.ts:273-311`; `credit.ts:835-884`.
- NAV inventory bucket and lien-agnostic scoring: `scoring.ts:777`, `:798-820`; `lat.md/finance.md:13`.

## What could not be verified
- Runtime dispatcher success for any tool (not probed).
- Full 365-day terminal-state behaviour of the receipt loop (no harness run).
- Exact behaviour of every sale outlet beyond the ones read (spot, elevator, forward, market-system were inspected by call site).

## Queries used
- `grep` for `WAREHOUSE_RECEIPT|warehouseReceipt|grainWithReceipts|eligibleCollateralFromState|collateralAdvanceCents|COLLATERAL_PLEDGE_PREFIX|lienSaleGuard|pledgedSaleAllowed|resolveCollateralValueCents|recordWarehouseReceipt|hasWarehouseReceipt`.
- `grep` for `lienSaleGuard` across `src/farmbench` to enumerate callers.
- `grep` for `collateralId` and `lotId` in `input-schema-fallbacks.ts`.
- Read `tests/collateral-receipt.test.ts` as supporting evidence of the intended contract (not as design authority).

## Evidence-class summary
- source-verified: all findings and stage conclusions.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt implementation notes; WR-03/WR-04 cross-checked against current source.

## Enhancement pass

Re-verified (source-verified, runtime not re-probed; seed 42, current ruleset, "standard diversified farm", 365 days):
- WR-01: `engine/lender.ts:169-189` (only `state.inventory.find`), `:236-242` (`grainWithReceiptsCents`).
- WR-02: `mix_tmr` now `tools/registry/inputs.ts:606-1188` with inline consumption at `:1086-1100`; `engine/value-added-processing.ts:775`; `engine/storage-logistics.ts:864`; `lienSaleGuard` call sites across `markets-tool-sell-spot.ts:231`, `logistics.ts:1448`, `marketing-contracts.ts:1129`, `market-system.ts:1425`, `manure.ts:86`, `diversification.ts:89`, `structures.ts:176`, `leases.ts:1008`, `perennial-blocks.ts:1058`, `machinery.ts:1471`, `machinery-auction.ts:177,412`.
- WR-03: `engine/lender.ts:815-825,855-867`; `public/engine.ts:701`; `public/engine-finance.ts:168`.
- WR-04: `engine/observe.ts:2866-2912` (`warehouseReceipt` at `:2900`); `tools/registry/finance.ts:1372-1381` (no receipt flag in `get_lender_status`).
- WR-05: `tools/registry/finance-credit.ts:1322-1332` (`valueCents: lot.valueCents` at `:1328`); `engine/lender.ts:199-229,709-743`.
- NEW-01: `engine/crop-zones.ts:1131` (lot id has no year); `engine/perennial-blocks.ts:883` (counter-example with year); no prune of lender markers.
- NEW-02: `engine/markets.ts:851` (`sellSpotLot` has no lien check) and callers `advanced-systems.ts:651`, `community.ts:715`, `lease-engine.ts:1314`, `market-channels.ts:1148` (guard only at `:742`).
- NEW-03: `tools/registry/finance-credit.ts:811-822`; `engine/lender.ts:640-651,759`; `engine/credit.ts:835-862`; `engine/finance.ts:281-289`.

Could not be re-verified: runtime dispatcher success for any tool; the 365-day terminal behaviour of the receipt loop; actual theft/sale sequencing in a run (no harness run authorised). The `input-schema-fallbacks.json` per-tool key lists could not be read (single very long lines; no `rg`), so schema claims are limited to the TS fallback authority.

Queries/reads used in this pass: `read` of `engine/lender.ts`, `engine/credit.ts`, `engine/markets.ts`, `engine/tile-drainage.ts` (cross-ref), `tools/registry/finance-credit.ts`, `tools/registry/finance.ts`, `tools/registry/inputs.ts`, `tools/registry/water-operations.ts`, `tools/registry/manure.ts`, `tools/registry/diversification.ts`, `tools/registry/logistics.ts`, `tools/registry/market-channels.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/community.ts`, `engine/lease-engine.ts`, `engine/market-system.ts`, `engine/marketing-contracts.ts`, `engine/observe.ts`, `public/engine.ts`, `lat.md/finance.md`; `grep` for `lienSaleGuard`, `recordWarehouseReceipt`, `pledgedSaleAllowed`, `consumeInventoryQuantity`, `pledgedCollateralValueCents`, `CREDIT_LIEN_RELEASE_PREFIX`, `mix_tmr`.

Enhancement evidence-class summary: 8 findings source-verified (4 confirmed, 1 corrected, 3 new); 0 committed-artifact; 0 runtime-probed; historical prompt notes re-checked, not trusted.
