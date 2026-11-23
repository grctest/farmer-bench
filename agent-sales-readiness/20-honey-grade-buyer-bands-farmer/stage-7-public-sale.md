# Stage 7 — Public sale

The agent must be able to call a public sale tool, have the engine's quote used, and have caller-supplied prices rejected. **Works.** `sell_product` and `sell_direct` both funnel into `sellLivestockProduct`, which rejects any price-like argument before it even looks up the catalog product, prices from `product.base_price.amount_cents`, applies the grade and band multipliers, and posts a balanced ledger. This is the strongest part of the loop.

## What works

- `sell_product` is registered at `src/farmbench/tools/registry/markets.ts#marketsToolEntries:1030-1044` (phase `M/A/E`, description explicitly says caller-supplied prices are ignored) and routes to `sellLivestockProduct` at `:1117-1124`. `sell_direct` is registered at `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:205-214` and reuses the same handler at `:376-383`, adding a channel premium as a separate ledger adjustment (`:389-404`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- Caller-price rejection is real and early: `PRODUCT_PRICE_ARGS` lists `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:100-110`), and a matching key returns `INVALID_SALE` with `reason: 'product price is catalog-controlled'` before catalog lookup (`:156-168`). The generated `sell_product` fallback schema exposes only `product`, `product_id`, `channel`, `qty`, `quantity`, etc. — no price key (`src/farmbench/tools/input-schema-fallbacks.json`). [[lat.md/tool-domains#Schema fallbacks]]
- Honey-specific constraints are enforced: the product must exist with `category === 'livestock'` (`:169-174`); honey accepts only `spot` or `auction` (`:175-183`); `auction` additionally requires a valid apiary nectar-season catalog and an in-season day (`:184-210`). [[lat.md/livestock#Apiary]]
- The quote is engine-derived: `baseRevenueCents = round(base_price × qty × (1 + certificationPremiumPct/100) × welfareMultiplier × honeyGate.priceMultiplier × productQualityMultiplier)` (`:551-557`); inventory is drawn down lot by lot with book value (`:612-641`); the ledger debits `cash`, credits `inventory` and `livestock_sales`, and `recordSaleReputation` updates processor reputation (`:643-686`). Result data echoes `revenueCents`, `productQualityMultiplier`, `honeyGradeMultiplier`, grade/certification/channel details (`:687-726`). [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **A caller can pre-seed the band that prices the sale.** `manage_bees action:standing` overrides raw counters and persists a preferred band (`registry-livestock-bees-actions.ts:1336-1369`), which the sale then trusts (`registry-livestock-sales.ts:467-486`). Caller prices are rejected, but caller *standing* is not — the effective price is still partly caller-controlled. See F-02.
- **The band premium is not the computed one.** The gate's `1.06` constant (`apiary-quality.ts:550`) stands in for `premiumPct`; reliable and suspended band premiums never apply (stage 4).
- **Grade reaches the price twice.** Both `apiaryHoneyMultiplier` and `lotQualityMultiplier` fold into `productQualityMultiplier` (`registry-livestock-sales.ts:227-254`), so a graded honey lot is discounted more than the published grade table says (stage 5).
- **`sell_spot` is not the honey path.** Its fallback schema exposes `priceCents` (`input-schema-fallbacks.json` → `tools.sell_spot`), but that tool prices crop lots; a honey product must go through `sell_product`/`sell_direct`. An agent following generic "sell spot" advice may aim at the wrong schema; the registry documents the redirect for crop products, not the reverse. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- **No runtime confirmation.** The single fixed-seed probe aborted at driver start, so the tool was verified from source and tests only (F-10).

## How to fix

1. Keep `PRODUCT_PRICE_ARGS` as-is, but apply the same engine-derived discipline to `manageBeesStanding` counters (F-02) so no caller input can set the band that feeds `honeyGate.priceMultiplier`.
2. Echo the actual applied standing premium and band cap in `sell_product` result data (currently only `channel` and `productQualityMultiplier` are echoed) so the agent can verify the quote.
3. Add a dispatcher regression test that passes `priceCents: 1` and `qty: 10` to `sell_product honey_extracted`, asserts `INVALID_SALE` and unchanged cash, then repeats without the price and asserts catalog-based `revenueCents`.

## Evidence

Source-verified: `markets.ts#marketsToolEntries:1030-1044,1117-1124`; `market-channels.ts#marketChannelsToolEntries:205-214,376-404`; `registry-livestock-sales.ts:100-110,148-174,175-211,551-557,612-686,687-726`; `input-schema-fallbacks.json tools.sell_product / tools.sell_spot`; `apiary-quality.ts:550`; `registry-livestock-bees-actions.ts:1336-1369`. Probe limitation: F-10.
