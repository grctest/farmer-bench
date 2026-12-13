# Verification - prompt 60

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite or model provider was run; runtime behavior is **not re-probed** and no ledger delta is claimed. No source, tests, config or lat.md files were modified.

## Read

- `README.md`, `lat.md/crops.md#Yield and harvest`, `lat.md/compliance-trade.md#Food safety`, `lat.md/community-welfare.md#Food-bank donation outlet`, `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/flowers.md`
- `src/farmbench/engine/grade-discounts.ts`, `market-sale-paths.ts#settledLotPriceCents`, `manure-storage.ts` (compost), `waste-system.ts` (duties), `food-safety.ts` (unsound lots, disposal), `community.ts` (donation), `flower-enterprise.ts` (disposal, budget), `flower-quality.ts` (grade resolution)
- `src/farmbench/tools/registry/market-channels.ts`, `tools/registry/community.ts`, `tools/registry/manure-storage.ts`, `catalog/data/markets/markets.json`, `catalog/data/products/`

## Not run

- `bun run farmbench smoke --seed 1` and any dispatcher tool-call probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.
