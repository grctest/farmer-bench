# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/sales-prompts/27-buyer-reputation-farmer.md`.

Method: `source-verified` anchor/caller tracing plus fixed-seed (`--seed 1`)
dispatcher probes (`run/probe-reputation-loop.ts`,
`run/probe-contracts-default.ts`, `run/probe-season.ts`).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | High | The `sell_spot` reputation premium is clamped away by the lot book-value cap. At score 75/100 the quote is 471/483c but `effectivePriceCentsPerUnit` is 460c and cash equals neutral (2,263,794c). `market-sale-paths.ts#settledLotPriceCents` takes `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` after the standing multiplier has already been folded into `unitPrice`. | Apply the book-value cap against the pre-standing grade-adjusted base quote, then apply `applyCounterpartyTerms` after the cap; or pass `bookValueIsCostBasisOnly: true` when `unitPrice` is a state-derived standing-adjusted quote. Add a regression test: score 100 sale must pay more than score 50 for a harvested lot. |
| F2 | High | `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` has no caller in `src/`. The only importer is `tests/unit/engine/p2-observation-market-paths.test.ts`; live paths use `getBuyerStanding` directly. | Either delete the helper and its test, or route `sell_spot`/`sell_direct` quote construction through it and add a caller test. Do not leave a published reputation-pricing helper dead. |
| F3 | High | A buyer default is unreachable and never blacklists. `recordDefaultReputation` is only called for a buyer at `marketing-contracts.ts:1179`, behind the `buyer_default:<contractId>` marker in `programsState.applications`; no `src/` code writes that marker (only reads at `marketing-contracts.ts:345, 1020`, `observe-views.ts:2809`). The seed-1 season and deferred-pay probe end with `defaults: 0` and `blacklistedBuyers: []`. | Add a buyer-default trigger in the deferred-pay collection (e.g. a seeded solvency draw per buyer and day that writes `buyerDefaultKey(contract.id)` before the evening settle), then let the existing haircut/blacklist/`recordDefaultReputation` cascade run. Add a test that a defaulting buyer's receivable is haircut and the buyer lands in `blacklistedBuyers`. |
| F4 | High | `buyerStandingBlock` is never reached through legal play. Delivery standing (`counterpartyStanding`) blends at half weight and cannot drop the band below `watch` from a neutral 50; the only score mover in play is `recordBuyerSale` (+1/+2). Probes show collapsed delivery standing → 25 / `watch` / no block, while an injected score 0 → `BUYER_SUSPENDED`. | Connect real negative events to the buyer score (defaults per F3, repeated unfulfilled direct orders via `adjustReputation` instead of only `counterpartyStanding`), or lower `REPUTATION_MIN_SCORE` band cut / add an explicit persisted blacklist write on default. |
| F5 | High | A wet-lot forward delivery violates the contract invariant and crashes the next tick. Delivering a 16.5%-moisture lot wrote `deliveredQuantity 1000`, `grossDeliveredQuantity 1021`, `scaleShrinkQuantity 21` against `quantity 1000`; the invariant at `state/invariants.ts:1945, 2048` (`delivered + shrink + moistureRejected + shortfall === quantity`) evaluates 1021 ≠ 1000 and throws `TypeError: forward contract FWD-0-1-0001 is invalid`. | Cap the gross tendered quantity to `remaining` in `settleDueForwardContracts` (do not divide `remaining` by `paidQuantityBu` into an over-fill), or reconcile the invariant on `grossDeliveredQuantity` consistently. Add a test for a forward delivery with scale shrink. |
| F6 | Medium | `buildObservation` prunes `sales.buyerStanding` and `sales.contracts` from every observation. `observe-views-slices.ts#boundSalesSlices` prunes them before the floor (`saleableLots`, `elevator`, `assetSales`), and `gradeDiscountLadder` is not in `SALES_SLICE_PRUNE_ORDER`, so the slice stays ~5,033 chars (> 900 budget) with both reputation slices gone. | Move a compact `buyerStanding` summary into the floor (or into the `elevator` slice: score, band, priceMultiplier, termsMultiplier, blacklisted), add `gradeDiscountLadder` to the prune order, and keep `contracts.blacklistedBuyers` visible when non-empty. |
| F7 | Medium | `get_reputation` with no `counterpartyId` is rejected by the dispatcher schema (`tools/registry.ts:613` lists it in required alternatives), so the whole-graph branch at `tools/registry/community.ts:467` is unreachable. `get_reputation {}` returns `VALIDATION_ERROR` ("must have required property 'counterpartyId'"). | Remove `get_reputation` from the required-args map in `tools/registry.ts` (the handler already supports an empty id) or split the graph read into its own no-arg tool. |
| F8 | Medium | A persisted-blacklisted buyer's `sign_marketing_contract` refusal code `BUYER_BLACKLISTED` (`marketing-contracts.ts:531`) is not in `tools/tool-codes.ts`, so the dispatcher rewrites it to `HARNESS_ERROR`. Signing also checks only the list, not `buyerStandingBlock`, so a band-blacklisted buyer can sign and is blocked only at delivery. | Register `BUYER_BLACKLISTED` in `tool-codes.ts`; replace the list check in `signForwardContract` with `buyerStandingBlock(state, input.buyer)` so band and list use one authority. |
| F9 | Medium | Better reputation buys almost no better terms. `reputationTermsMultiplier` only moves the forward shortfall adder (`15 * (2 - terms)`: 473,000c vs 471,000c on 1,000 bu) and the processor pickup lag (14 → 13 days); contract price, quantity and payment timing ignore the buyer score. `elevatorSettlementWithReputation` is explicitly advisory. | Use `getBuyerStanding(...).termsMultiplier` when pricing the signing offer (e.g. shortfall adder quoted at signing, payment delay for deferred pay) or extend the terms effect to contract fee bands. |
| F10 | Low | `get_market_standing` publishes `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales` but no reputation scores or multipliers (`market-channels.ts:475`), so an agent must join it with `get_reputation`/`get_standing`. | Include the `getBuyerStanding` snapshot (score, band, priceMultiplier, termsMultiplier, blacklisted) per buyer in `get_market_standing`. |

## Regression scenarios

Each finding needs a positive and a negative regression scenario in the test
suite (or a fixed-seed dispatcher probe):

- **F1** — score-100 `sell_spot` on a harvested lot pays > score-50 (positive);
  score-50 still pays the base quote (negative).
- **F2** — a sale price equals `counterpartySalePriceCents`-derived stand if the
  helper is kept, or the helper is removed (negative: no dead export).
- **F3** — a required deferred-pay collection with the buyer-default marker
  haircuts the receivable, blacklists the buyer, and calls
  `recordDefaultReputation` (positive); the control buyer pays in full (negative).
- **F4** — a genuinely defaulting buyer is refused by `sell_spot` with
  `BUYER_SUSPENDED` (positive); a buyer who never defaulted is not (negative).
- **F5** — a forward delivery of a wet lot completes without an invariant throw
  (positive); a dry lot still settles at the same quantities (negative).
- **F6** — `get_observation` contains `buyerStanding` for a seeded run (positive);
  the total sales slice stays inside `SALES_SLICE_CHAR_BUDGET` (negative).
- **F7** — `get_reputation {}` returns the whole graph (positive); an invalid id
  still returns `VALIDATION_ERROR` (negative).
- **F8** — `sign_marketing_contract` for a blacklisted buyer returns
  `BUYER_BLACKLISTED` (not `HARNESS_ERROR`) and a band-blacklisted buyer is also
  refused (positive); a neutral buyer still signs (negative).
- **F9** — a trusted buyer's signing terms are strictly better than neutral
  (positive); neutral terms are unchanged (negative).

## Notes

- All probe state injections are documented in the probe headers and do not
  modify `src/`.
- The prior static-only report was overwritten: this run re-derives findings from
  the current tree with runtime probes.
