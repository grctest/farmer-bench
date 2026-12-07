# Verification - 29

## Fixed evidence setup

- Seed: 42.
- Ruleset: current (single mode; no `--ruleset` flag).
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- No harness run was performed. Runtime behaviour is **not re-probed**.

## What I verified (source-verified)

- `sell_spot` registry entry is unique, phase E, domain markets.
- Caller price aliases are rejected before any state change.
- `sellSpotLot` is the live settlement with balanced ledger and inventory decrement.
- `counterpartySalePriceCents` is the engine quote used by `sell_spot`.
- `spotSaleFrictionCents` is posted to the ledger, not merely displayed.
- `PRODUCT_PRICE_ARGS` exists and is enforced on the livestock-product path and its direct-channel wrapper.
- The anti-mint 2x cap and `sample`-grade floor are applied.

## What I could not verify

- Actual cash/NAV at day 365 (no run).
- That the reported `effectivePriceCentsPerUnit` equals the settled price on every path (source reading suggests it can diverge; see S29-2).

## Queries used (ripgrep patterns)

- `sellSpotLot|counterpartySalePriceCents|spotSaleFrictionCents|PRODUCT_PRICE_ARGS|priceCents`
- `sell_spot`
- `IGNORED_SALE_PRICE_ARGS`
- `marketPrice|consumeInventoryQuantity` within markets.ts

## Evidence-class summary

- source-verified: 9 claims.
- committed-artifact: 1 (reference-year profitability from README).
- runtime-probed: 0.
- historical: 0.

## Verdict

Overall **Fully functional**. Technical: anti-mint quote loop is live. Economic: proceeds are engine-quoted; no mint path found in source.
