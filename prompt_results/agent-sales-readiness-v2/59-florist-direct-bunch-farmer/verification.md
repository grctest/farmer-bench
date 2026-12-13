# Verification - prompt 59

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite or model provider was run; runtime behavior is **not re-probed** and no ledger delta is claimed. No source, tests, config or lat.md files were modified.

## Read

- `README.md`, `lat.md/marketing-channels.md#Direct channels`, `lat.md/flowers.md`, `lat.md/catalog-domains.md`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/compliance-trade.md#Certifications`, `lat.md/crops.md#Yield and harvest`, `lat.md/enterprise-economics.md#Chains and sale paths`
- `src/farmbench/engine/direct-channels.ts` (full), `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/flower-contract.ts`, `src/farmbench/engine/flower-quality.ts` (grade readers), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-system.ts` (delivery misses), `src/farmbench/engine/observe-views.ts` (channel read)
- `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` and channel reads), `src/farmbench/catalog/data/markets/markets.json`
- `package.json` scripts (probe command candidates)

## Not run

- `bun run farmbench smoke --seed 1` and any dispatcher tool-call probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.
