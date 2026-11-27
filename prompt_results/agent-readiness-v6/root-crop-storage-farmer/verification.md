# Verification — root-crop storage farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `crop-operations.md`, `crops.md`, `marketing-channels.md`, `events-markets.md`, `enterprise-economics.md`, `compliance-trade.md`, `environmental-systems.md`, `weather.md`, `finance.md`, `finance-night.md`, `scoring.md`, `state-seams.md`, `invariants.md`, `scheduler.md`, `tool-plumbing.md`, `navigation.md`. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/storage.ts`, `src/farmbench/tools/registry/operations.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/drying.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/harvest.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/field-history.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/catalog/data/grain-handling.json`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: verdicts, evidence chains, and F24-01.
- **committed-artifact**: README/CHANGELOG statements on root-storage unit-mismatch and root-crop disease observability fixes.
- **historical**: prior audits not used as authority.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher runs, or live providers. Seed 1 is a documentation header only.

## Caveats and unresolved checks

- Parallel A1–A16 remediation may change these paths after this snapshot; re-check live source.
- F24-01 remains unresolved; both Night shrink call sites were verified by source, not runtime. Root-crop profitability was not measured.
