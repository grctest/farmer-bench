# Verification — Identity-preserved / malting-barley contract grower

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `compliance-trade.md`, `crop-operations.md`, `crops.md`, `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`, `scheduler.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry/markets-specialty.ts`, `tools/registry/markets.ts`, `tools/registry/market-sale-redirect.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/inputs.ts`, `tools/registry/field-work.ts`, `tools/registry/sprayer-hygiene.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/specialty-contracts.ts`, `engine/input-market.ts`, `engine/crop-nutrients.ts`, `engine/crop-quality.ts`, `engine/crop-completion.ts`, `engine/crop-operations.ts`, `engine/marketing-contracts.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/market-system.ts`, `engine/lender.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/state/invariants.ts`, `engine/scoring.ts`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior findings V25-01 through V25-06 are remediated in current source and are listed as historical, not current.
- F25-01 is a stale-helper finding: the symbol exists but has no live caller (source-verified caller scan over all `src/**/*.ts`).
- No fixed-seed specialty-grain run was executed; persona profitability is unproven.
