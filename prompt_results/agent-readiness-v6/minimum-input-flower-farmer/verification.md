# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/crop-completion.ts` (flower harvest/cooling), `engine/infrastructure-assets.ts` (cooler gates/capital), `engine/crop-zones.ts` (zoned harvest, heat group), `engine/timing-curves.ts` (heat rules), `engine/flower-quality.ts`, `engine/flower-contract.ts`, `engine/flower-enterprise.ts`, `engine/postharvest.ts`, `tools/registry/storage.ts#hold_produce`, `engine/crop-quality.ts` (produce profile), `engine/input-market.ts`, `tools/registry-work-order-planting.ts`, `engine/agronomy.ts`, `engine/phenology.ts`, `engine/labor.ts`, `engine/direct-channels.ts`, `engine/market-sale-paths.ts`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas and phases | source-verified |
| Seed deposit/fill and units | source-verified |
| Input-withholding quality path | source-verified |
| Cooler gate and zoned bypass | source-verified |
| Holding-tool absence | source-verified |
| Flower heat rules present | source-verified |
| Prior MI/AUD/HI status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.
