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
