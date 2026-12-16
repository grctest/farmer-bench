# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/value-added-processing.py` equivalents, specifically `engine/value-added-processing.ts` (lines register, batch, shelf life, sale gate, Night), `engine/postharvest.ts`, `engine/storage-logistics.ts`, `engine/food-safety.ts`, `engine/market-sale-paths.ts`, `engine/chain-audit.ts`, `engine/observe-alerts.ts`, `tools/registry/value-added-processing.ts`, `tools/registry/markets.ts`, `tools/registry/market-channels.ts`, `engine/state/nav.ts`, `engine/state/invariants-extra.ts`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, registrations | source-verified |
| Flower lines, raw-input mapping, yield, prices | source-verified |
| Shelf life, spoilage, Night pass | source-verified |
| Sale gate and lineage | source-verified |
| Packaging absence | source-verified |
| Prior VA/AUD status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.
