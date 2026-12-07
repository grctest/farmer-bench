# Stage 10 — Sale economics by quality grade (oats)

**Stage question:** Do every oats outlet settle from persisted lot truth (grade, moisture, test weight, dockage) with 400¢/bu reference, no caller-supplied price, consistent `sell_spot`/`sell_product`, and a real food-grade premium only under contract?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `sell_spot`, `sell_product`, elevator/contract tools registered. |
| Reachable | ✔ | source-verified | Requires a harvested lot and an outlet. |
| Executed | ✔ | source-verified | Handlers call `settledLotPriceCents` / `buildSettlementTicket`. |
| Effective | ✔ | source-verified | Grade discount and contract fallback change cash. |
| Observable & recoverable | ✔ | source-verified | Refusal codes and disposal paths. |
| Settled & durable | ✔ | source-verified | Ledger posts once; receivable persists. |
| Repeatable & economical | ? | not re-probed | No runtime; no profitability claim. |

## Trace

`sell_spot` / `sell_product` → `registry/markets-tool-sell-spot.ts` / `market-sale-redirect.ts` → `assertLotSaleable` (`elevator.ts:456`) → `settledLotPriceCents` (`market-sale-paths.ts:474`) → `buildSettlementTicket` (`elevator.ts:916`) → `postLedgerEntry` → cash/receivable → NAV.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Spot reference 400¢/bu | `oats.json` `base_price.amount_cents = 400` | source-verified | Present |
| Settlement authority | `src/farmbench/engine/market-sale-paths.ts:474` `settledLotPriceCents` | source-verified | Present |
| Grade discounts applied | `market-sale-paths.ts` `qualityAdjustedPriceCents` / `GRADE_DISCOUNTS` (oats `feed` 0.12, `malting` 0) | source-verified | Present |
| Food-grade oats programme | `src/farmbench/engine/specialty-contracts.ts:779` `food_grade_oats` (75¢ premium) | source-verified | Present |
| Oats is contract-discounted | `src/farmbench/engine/timing-curves.ts:1041` `CONTRACT_DISCOUNTED_CROPS` includes `oats` | source-verified | Present |
| Fallback 0.8 | `src/farmbench/engine/timing-curves.ts:1111` `CONTRACT_FALLBACK_FACTOR` | source-verified | Present |
| Ticket build | `src/farmbench/engine/elevator.ts:916` `buildSettlementTicket` | source-verified | Present |
| Straw income once-key | `src/farmbench/engine/market-sale-paths.ts:245` `strawIncomeOnceKey` | source-verified | Present |

## Source-verified specifics

- `settledLotPriceCents` derives grade from lot-carried `donRiskPct`, `germinationPct`, `bruisePct`, `moisturePct` and `severeMoisturePct` before applying the market price; a caller grade label cannot clear a moisture-induced `sample` (lines 477-519).
- An uncontracted oats lot settles at `CONTRACT_FALLBACK_FACTOR = 0.8` × the feed/spot band, per the oats comment at `timing-curves.ts:1047`.
- `STRAW_INCOME_POST_KEY` and `strawIncomeAlreadyPosted` prevent a straw lot from being paid twice.

## Gaps

- The malting/food-grade premium (75¢ for oats) is applied in the specialty/quote channel, not in `settledLotPriceCents`; selling an in-spec oats lot at plain `sell_spot` earns no food-grade premium. This is intended if the premium is contract-only, but it is a **Medium** economic observability point: the agent must find the contract outlet.
- No runtime proof that `sell_spot` with `scheduleHaul:true` and the `sell_product` redirect agree; both are wired to the same settlement authority but not probed.
