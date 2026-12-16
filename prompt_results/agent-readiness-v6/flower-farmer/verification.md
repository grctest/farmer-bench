# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), `lat.md/flowers.md` read in full, targeted sections listed in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `catalog/schemas.ts` (flower ids), `engine/flower-contract.ts`, `engine/flower-quality.ts`, `engine/flower-enterprise.ts`, `engine/crop-completion.ts` (flower harvest/cooling), `engine/crop-zones.ts` (zoned cuts), `engine/postharvest.ts`, `engine/infrastructure-assets.ts` (cooler), `tools/registry/storage.ts#hold_produce`, `engine/crop-quality.ts#produceHoldingProfileForCrop`, `engine/direct-channels.ts`, `catalog/data/markets/markets.json`, `engine/transplants.ts`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Flower ids, units, grades, channels | source-verified |
| Cut windows/counters, zoned lots, labour keys | source-verified |
| Cooler gates and capital basis | source-verified |
| Postharvest line and shelf life | source-verified |
| Missing holding tool and NAV line | source-verified |
| Prior AUD/FF/HI status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.
