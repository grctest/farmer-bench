# Verification — Co-op and price-hedging farmer

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `community-welfare.md`, `marketing-channels.md`, `enterprise-economics.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `scoring.md`, `catalog-domains.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `season-workflows.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry/finance.ts`, `tools/registry/markets.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/community.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `engine/coop.ts`, `engine/coop-system.ts`, `engine/finance/transfers-night.ts`, `engine/finance/lending-night.ts`, `engine/marketing-contracts.ts`, `engine/options.ts`, `engine/markets.ts`, `engine/market-system.ts`, `engine/financial-lifecycle.ts`, `engine/finance/lifecycle-night.ts`, `engine/negotiation.ts`, `engine/reputation.ts`, `engine/buyer-standing.ts`, `engine/observe.ts`, `engine/scoring.ts`, `engine/state/invariants-advanced-systems.ts`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior finding V21-01 (caller fairPriceCents seeds negotiation reservation) is remediated: `open_negotiation` ignores caller value and derives an engine/catalog mark.
- Callers of `contractCancelOutcome` / `contractRollOutcome` were not executed; fee findings are code-trace conclusions.
- No fixed-seed co-op/hedging run was performed; persona profitability is unproven.
