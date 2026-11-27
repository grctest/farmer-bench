# Verification — Pure tenant farmer (lease-only, zero owned acres)

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md`, `enterprise-economics.md`, `compliance-trade.md`, `information-programs.md`, `crops.md`, `crop-operations.md`, `scheduler.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `season-workflows.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry/leases.ts`, `tools/registry/land-auctions.ts`, `tools/registry/finance.ts`, `tools/registry/programs.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/lease-engine.ts`, `engine/lease-shared.ts`, `engine/leases.ts`, `engine/parcel-transfers.ts`, `engine/finance/obligations-night.ts`, `engine/finance/lending-night.ts`, `engine/state/land-state.ts`, `engine/state/opening-scenarios.ts`, `engine/run-config.ts`, `engine/water-rights.ts`, `engine/programs.ts`, `engine/crop-completion.ts`, `engine/scheduler/index.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/observe.ts`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior F20-01/F20-02 caller-forged settlement findings are remediated in current source; they are not repeated as current findings.
- Payable-wall and flex-attribution findings are code-trace conclusions, not runtime observations.
- Zero-owned-acre opening path and 365-day tenant profit were not executed.
