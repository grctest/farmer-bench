# Verification - prompt 61

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite or model provider was run; runtime behavior is **not re-probed** and no ledger delta is claimed. No source, tests, config or lat.md files were modified.

## Read

- `README.md`, `lat.md/marketing-channels.md`, `lat.md/crops.md#Yield and harvest`, `lat.md/compliance-trade.md#Food safety`, `lat.md/catalog-domains.md#Products, markets, and finance`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/flowers.md`
- `src/farmbench/engine/value-added-processing.ts` (lines, batch, night, gates), `engine/food-safety.ts` (hold/unsound gate, traceability), `engine/market-sale-paths.ts` (settlement), `engine/grade-discounts.ts`, `engine/flower-quality.ts`, `engine/flower-contract.ts`
- `src/farmbench/tools/registry/markets.ts` (`sell_product`, `sellFinishedGoodLot`), `tools/registry/market-channels.ts` (`sell_direct`), `tools/registry/value-added-processing.ts` (`build_processing_line`, `process_value_added_batch`), `tools/registry.ts`
- `src/farmbench/catalog/data/markets/markets.json`, `catalog/data/products/`

## Not run

- `bun run farmbench smoke --seed 1` and any dispatcher tool-call probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.
