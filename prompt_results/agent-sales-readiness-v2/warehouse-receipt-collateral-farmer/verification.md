# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified
  farm". Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.
- No mount errors were encountered while reading this project.

## What was verified

- Collateral valuation and warehouse receipts:
  `src/farmbench/engine/lender.ts:130-351` (`EligibleCollateral`,
  `WAREHOUSE_RECEIPT_PREFIX`, `recordWarehouseReceipt`, `eligibleCollateralFromState`,
  `collateralAdvanceCents`).
- Pledge, payoff, release and guard: `src/farmbench/engine/lender.ts:561-964`;
  `src/farmbench/engine/credit.ts:827-889`.
- Tools: `src/farmbench/tools/registry/finance-credit.ts:778-1427`
  (`pledge_collateral`, `release_lien`, `pay_off_lien`, `record_warehouse_receipt`),
  `src/farmbench/tools/registry/finance.ts:358-470` (`borrow_operating_line`),
  `:1379-1650` (`get_lender_status`).
- Sale outlets: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:180-840`;
  `src/farmbench/engine/market-system.ts:1562`;
  `src/farmbench/tools/registry/market-channels.ts:770-1020`;
  `src/farmbench/engine/marketing-contracts.ts:1130-1210`;
  `src/farmbench/tools/registry/machinery.ts:1490-1530`;
  `src/farmbench/tools/registry/machinery-auction.ts:170-200`, `:400-440`;
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:477-1700`;
  `src/farmbench/tools/registry/community.ts:1380-1600`.
- NAV and recovery: `src/farmbench/engine/scoring.ts:1-40`, `:1063-1160`;
  `src/farmbench/engine/fsa.ts` (grep for pledge/collateral/lien: none).

## What could not be verified

- The actual seed-1 dispatcher behaviour (whether a pledge is filed, the exact draw
  ceiling, the sale of a pledged lot) - no probe was authorized.
- Whether any invariant assertion rejects the intermediate states in the re-borrow/release
  sequence; only the code path was read.
- Whether `assertStateInvariants` validates the `applications` markers at all.

## Queries used

- `grep` over `src/farmbench` for `LIEN_LOCK_MODE`, `COLLATERAL_PLEDGE_PREFIX`,
  `eligibleCollateralFromState`, `collateralAdvanceCents`, `lienSaleGuard`,
  `lienSaleStatusForLot`, `fishLienSaleGuard`, `pledgedCollateralHeadroomCents`,
  `pledgedCollateralValueCents`, `collateralValueKey`, `deriveCollateralFunds`,
  `lenderLineLimitCents`, `borrowingBaseFromState`, `warehouse_receipt`,
  `record_warehouse_receipt`, `pledge_collateral`, `release_lien`, `pay_off_lien`,
  `equipmentId`, `harvestLog`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 8 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Known-good checks

- Caller-declared collateral value is ignored and echoed
  (`src/farmbench/tools/registry/finance-credit.ts:797-804`).
- Pledge markers are idempotent and headroom is derived from live markers
  (`src/farmbench/engine/lender.ts:641-652`, `:777-795`).
- Released collateral is excluded from headroom (`src/farmbench/engine/credit.ts:841-846`).
- Sale of a released lot settles the same lot it priced and posts once
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:752-776`).
