# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- No harness run, no `bun test`, no live model provider and no lat CLI. Runtime behaviour is
  **not re-probed**; claims are **source-verified** from current source.

## What was verified

- Collateral eligibility and advance: `src/farmbench/engine/lender.ts:140-350`.
- Pledge/payoff/release markers and guard: `src/farmbench/engine/lender.ts:560-867`.
- Tools: `src/farmbench/tools/registry/finance-credit.ts:780-1064`, `:1270-1360`.
- Sale-guard call sites: `markets-tool-sell-spot.ts:231`, `marketing-contracts.ts:1129`,
  `market-system.ts:1425`, `logistics.ts:1448`, `markets.ts:176/695/929`,
  `market-channels.ts:742`, `machinery.ts:1471`, `machinery-auction.ts:177/412`,
  `leases.ts:1008`, `structures.ts:176`, `manure.ts:86`, `diversification.ts:89`.
- Orientation: `src/farmbench/engine/observe.ts:2866-2912`.
- Lien-lock descriptor: `src/farmbench/engine/transaction-friction.ts:362-390`.

## What could not be verified

- A full-play seed-1 run: whether a receipt is filed and pledged in practice, and the exact
  operating-line limit change. No dispatcher probe was authorized.
- Whether every single sale handler outside the ones listed calls the guard; the listed set is
  broad but I did not exhaustively enumerate all 100+ tools.
- Exact NAV bucket composition at runtime; only the documented lien-agnostic policy was checked.

## Queries used

- `grep` over `src/farmbench` for `lienSaleGuard`, `eligibleCollateralFromState`,
  `collateralAdvanceCents`, `COLLATERAL_PLEDGE_PREFIX`, `LIEN_LOCK_MODE`,
  `recordWarehouseReceipt`, `recordLienPayoff`.
- Direct reads of the cited files and lat.md sections.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source (no runtime probe):

- `lender.ts:169-189` (receipt), `:233-305` (eligible collateral), `:308-335` (borrowing base),
  `:632-651` (pledge), `:653-681` (pending pledge), `:699-706` (payoff), `:746-784`
  (funds/release), `:815-867` (sale guard).
- `finance-credit.ts:755-857` (pledge), `:860-949` (release), `:952-1064` (payoff),
  `finance.ts:771-788` (disbursement converts a pending pledge).
- `observe.ts:2866-2912`; `transaction-friction.ts:362-390`; `scoring.ts:14-15` (LC-16).
- Sale-guard call sites re-grepped: 17 external `lienSaleGuard(` call sites (plus one inside
  `fishLienSaleGuard`). The original verification list
  is now incomplete - `perennial-blocks.ts:1058` also calls the guard; the rest match.
- All six original findings reproduced. One new finding: a pending pledge neither reserves the lot
  nor re-checks it at disbursement.
- Could not verify: a full seed-1 run (whether a receipt is pledged in practice, the exact limit
  change, NAV at runtime). Runtime not re-probed.

Queries used: `grep` for `lienSaleGuard(`, `marketPriceForLot`, `recordPendingPledge`,
`pendingPledgeFor`, `COLLATERAL_PLEDGE_PENDING_PREFIX`, `collateral_value`, `INPUT_STOCK_CAPS`,
`policy.fields`; direct reads of the files above.

Evidence-class summary: source-verified 7 findings (6 confirmed, 1 new); runtime-probed 0;
committed-artifact 0; historical 0.
