# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/field-zones.ts`, `engine/crop-zones.ts` (zone plant/harvest, parity helper, heat group, lot ids), `engine/zone-fanout.ts`, `engine/crop-completion.ts` (cooler gate), `engine/infrastructure-assets.ts`, `engine/zone-observability.ts`, `engine/postharvest.ts`, `engine/storage-logistics.ts`, `engine/value-added-processing.ts`, `engine/market-sale-paths.ts`, `tools/registry-work-order-zones.ts`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Zone bounds/tolerance/acres | source-verified |
| Per-zone plant/harvest, cut numbers, lot ids | source-verified |
| Bunch unit preservation and mass-path guards | source-verified |
| Cooler-gate bypass in zoned harvest | source-verified |
| Dead planter-parity helper | source-verified |
| Prior ZO/AUD status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.
