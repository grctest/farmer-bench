# Verification — Custom-hire operator (selling field services)

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `enterprise-economics.md`, `machinery-labor.md`, `community-welfare.md`, `scheduler.md`, `finance.md`, `finance-night.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry/market-channels.ts`, `tools/registry/finance.ts`, `tools/registry/machinery.ts`, `tools/registry/markets.ts`, `tools/registry/shop.ts`, `tools/registry/community.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/custom-job-market.ts`, `engine/ancillary-income.ts`, `engine/contractor-capacity.ts`, `engine/coop-system.ts`, `engine/equipment-acquisition.ts`, `engine/machinery-system.ts`, `engine/shop.ts`, `engine/machinery.ts`, `engine/scheduler/capacity.ts`, `engine/reputation.ts`, `engine/community.ts`, `engine/finance.ts`, `engine/observe.ts`, `engine/scoring.ts`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior findings V26-01 through V26-04 are remediated in current source (Night booking settlement, standing effects, work-order creation, net revenue parity).
- F26-01 is a code-trace conclusion from the hardcoded `operation` override; no runtime field effect was probed.
- No fixed-seed custom-hire run was executed; persona profitability is unproven.
