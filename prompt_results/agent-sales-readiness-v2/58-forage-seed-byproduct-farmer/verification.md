# Verification - prompt 58

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite or model provider was run; runtime behavior is **not re-probed**. No source, tests, config or lat.md files were modified.

## Read

- `README.md`, `lat.md/marketing-channels.md`, `lat.md/crops.md` (forage enterprise), `lat.md/catalog-domains.md`, `lat.md/livestock-systems.md` (forage test turnaround)
- `src/farmbench/engine/forage.ts`, `forage-constants.ts`, `crop-quality.ts` (storage), `input-market.ts` (deposit/cancel), `diversified-enterprises.ts#byproductSaleGate`, `market-system.ts`, `profit-opportunities.ts`, `observe.ts`, `observe-views.ts`, `market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/registry/markets.ts` (`sell_forage`, `sell_product`), `tools/registry-work-order-forage.ts` (`manage_forage`), `tools/registry/markets-specialty.ts`, `tools/registry/market-channels.ts`, `tools/livestock/registry-livestock-sales.ts`

## Not run

- `--seed 1` 365-day dispatcher probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.
