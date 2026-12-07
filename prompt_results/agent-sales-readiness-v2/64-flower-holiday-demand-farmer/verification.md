# Verification - 64 flower-holiday-demand-farmer

## Fixed evidence setup

- Seed: 42 (prompt suggests `--seed 1`; no run was made).
- Ruleset: current working tree.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime statements are "not re-probed".

## What was verified (source-verified)

- Seeded step and mean reversion: `src/farmbench/engine/markets.ts:498`, `:408`, `:511`.
- Nightly caller: `src/farmbench/engine/market-system.ts:341`.
- Seasonal factor and amplitude: `src/farmbench/engine/markets.ts:471`, `:409`, `:490`.
- Flower profiles: `src/farmbench/engine/markets.ts:382`, `:388`.
- Harvest windows: `src/farmbench/catalog/data/crops/cut_flowers.json:9`; `sunflower_flowers.json:9`.
- Catalog base prices and provenance: `src/farmbench/catalog/data/crops/cut_flowers.json:44`; `src/farmbench/engine/scenario.ts:638-662`.
- Fallback base prices and provenance: `src/farmbench/engine/markets.ts:232`, `:397`.
- Capacity gate: `src/farmbench/engine/direct-channels.ts:115`; `src/farmbench/tools/registry/market-channels.ts:878`.
- Demand headroom: `src/farmbench/engine/flower-enterprise.ts:219`, `:297`.
- Raw flower perishability: `src/farmbench/engine/crop-quality.ts:1232-1320`; `src/farmbench/engine/flower-quality.ts:153`; caller `src/farmbench/engine/agronomy.ts:2139`.
- Caller price rejection: `src/farmbench/engine/markets.ts:156`; `src/farmbench/tools/registry/market-channels.ts:857`; `src/farmbench/tools/registry/diversification.ts:620`.

## What could not be verified

- Any 365-day ledger delta or NAV path: the dispatcher probe is not authorized and the harness was not run.
- The exact realized close on a holiday day: the Gaussian value was computed by hand from the published constants, not executed.
- The opt-in market-report notice cadence: the notice path was not traced to a live caller in this pass.

## Commands/queries used

No shell was available. Directory-scoped `grep` (include `*.ts`, path `src/farmbench`) and direct `read` of the files above. Some grep calls returned no match for strings that were later read in the file, so every load-bearing symbol was confirmed by `read`.

## Evidence-class summary

- source-verified: 5 findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## AGENTS.md checklist

`lat.md`, source and tests were not modified (audit brief), and `lat check` could not run (lat CLI not installed, no shell). All output is confined to this directory.
