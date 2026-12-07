# Verification - 63 flower-grade-premium-farmer

## Fixed evidence setup

- Seed: 42 (prompt suggests `--seed 1`; no run was made).
- Ruleset: current working tree.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime statements are "not re-probed".

## What was verified (source-verified)

- Florist grade ladder: `src/farmbench/engine/flower-contract.ts:33`.
- Harvest grade and persisted snapshot: `src/farmbench/engine/flower-quality.ts:55`, `:16`, `:153`.
- Sale-grade resolution: `src/farmbench/engine/flower-quality.ts:240`.
- Canonical haircuts and alias: `src/farmbench/engine/grade-discounts.ts:21`, `:61`, `:82`.
- Grade-adjusted price: `src/farmbench/engine/market-sale-paths.ts:398`, `:562`.
- Lot value cap: `src/farmbench/engine/market-sale-paths.ts:597`, `:687`.
- Standing premium and clamp: `src/farmbench/engine/direct-channels.ts:92`, `:101`, `:208`.
- Standing double application: `src/farmbench/tools/registry/market-channels.ts:1095`, `:1113`; `src/farmbench/engine/reputation.ts:109`.
- Caller alias handling: `market-channels.ts:857`; `markets.ts:824`; `markets-specialty.ts:1358`; `diversification.ts:620`.
- Catalog channel grades: `src/farmbench/catalog/data/markets/markets.json:109`, `:126`.
- Florist demand settlement from lot grade: `src/farmbench/engine/flower-enterprise.ts:352`.

## What could not be verified

- Any 365-day ledger delta, standing change or capacity effect: the dispatcher probe is not authorized and the harness was not run.
- Exact cent-level standing effect: derived from the two formulas, not executed.

## Commands/queries used

No shell was available. Directory-scoped `grep` (include `*.ts`, path `src/farmbench`) and direct `read` of the files above. Some grep calls missed strings that were later read in the file, so every load-bearing symbol was confirmed by `read`.

## Evidence-class summary

- source-verified: 5 findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## AGENTS.md checklist

`lat.md`, source and tests were not modified (audit brief), and `lat check` could not run (lat CLI not installed, no shell). All output is confined to this directory.
