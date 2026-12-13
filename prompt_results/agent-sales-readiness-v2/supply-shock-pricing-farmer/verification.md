# Verification - supply-shock-pricing farmer

## Fixed evidence setup

- Seed: `42` (the prompt suggests `--seed 1`; `42` is used for batch consistency)
- Ruleset: `realism_v1`
- Opening scenario: canonical standard opening
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model provider or test suite was run.

## Verified (source-verified)

- The shock catalog is loaded and consumed: six input/infrastructure definitions in `catalog/data/supply-shocks/shocks.json` (fuel, fertilizer, parts, grid, bridge, broadband).
- `rollSupplyShocks` draws per definition on the `supply.shocks` stream from a live tick system (`supply-shocks.ts:240-260,273-380`), once per year, keyed to day 1 (SS-4).
- `createSupplyShockRecord` persists category, dates, severity, multiplier, rationing, substitutes and resolved product ids (`:20-71`); the duration draw omits the shock id (NEW-01).
- `supplyShockPriceMultiplier` and `supplyShockRationingPct` feed the input order, input quote and diesel paths (`input-market.ts:734,751`; `market-input-quote.ts:83,150`; `machinery.ts:1504`); severity is ignored (SS-2).
- Rationing revalidates pending deliveries with real cash refunds (`supply-shocks.ts:435-530`).
- No output-commodity category exists and no sale quote reads shock records; the read context reports `salePriceEffect: 'none'` (SS-1).
- Supplier price shocks fire at 0.2 probability / +25% on the seeded quote path, but only the fuel terminal enables the policy (SS-5).
- Persisted `inputMarket.stock` is read and never written (SS-3); `inputMarket.reputation` is never read (SS-6).
- Caller price inputs are rejected on sale and echoed as ignored on input orders.

## Not verified

- Realized seed-42 shock costs over 365 days, and which shocks the seed actually rolls.
- Live dispatcher behaviour of the revalidation refund path.

## Queries used

- grep: `supplyShockPriceMultiplier|rationedSupplyQuantity|rollSupplyShocks|createSupplyShockRecord` across `src/farmbench`; `inputMarket` in `engine/`; `'id'|'category'|affected_product_categories` in `shocks.json`.
- Direct reads: `supply-shocks.ts` (1-180, 230-530), `shocks.json`, `advanced-systems-state.ts` (329-345), `input-market.ts` (80-95, 660-800), `market-input-quote.ts` (75-160), `market-rhythm.ts` (337-372), `marketing-plan.ts` (120-155).

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: the prior run's finding ids were read and every disposition re-derived from current source (SS-1..SS-5 and NEW-01 confirmed; SS-6 new).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Partially functional**. Economic result: **Not verifiable** from source alone.
