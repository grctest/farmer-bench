# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `catalog/schemas.ts`, `engine/varieties.ts`, `catalog/data/varieties` rows, `engine/field-history.ts`, `engine/crop-plan.ts`, `engine/crop-zones.ts` (lot ids), `engine/crop-completion.ts` (`FL-` lot), `engine/storage-logistics.ts`, `engine/value-added-processing.ts`, `engine/postharvest.ts`, `engine/markets.ts`, `engine/market-sale-paths.ts`, `engine/specialty-contracts.ts`, `engine/marketing-contracts.ts`, `engine/flower-enterprise.ts`, `engine/direct-channels.ts`, `catalog/data/markets/markets.json`, `engine/state/nav.ts`, `tools/registry/leases.ts` (L- parsing).
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Distinct crop ids, units, channels | source-verified |
| Shared history and labour contention | source-verified |
| Lot prefix behavior | source-verified |
| Allocation/NAV gaps | source-verified |
| Prior MX/AUD status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.
