# Verification — co-op and price-hedging farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `community-welfare.md`, `marketing-channels.md`, `enterprise-economics.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `scoring.md`, `catalog-domains.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `season-workflows.md`. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/tools/registry/market-rhythm.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (+ JSON), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/coop.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/marketing-contracts.ts`, `src/farmbench/engine/options.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/negotiation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/financial-lifecycle.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/state/invariants-advanced-systems.ts`, `src/farmbench/engine/state/invariants.ts`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: verdicts, evidence chains, and F21-01.
- **committed-artifact**: README/CHANGELOG statements on caller-seeded price remediation elsewhere and the scripted driver.
- **historical**: prior audits not used as authority.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher runs, or live providers. Seed 1 is a documentation header only.

## Caveats and unresolved checks

- Parallel A1–A16 remediation may change these paths after this snapshot; re-check live source.
- F21-01 remains unresolved; hedged-season profitability was not measured and no runtime settlement order is claimed.
