# Verification — Irrigation and water-rights farmer

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `land-water.md`, `crops.md`, `weather.md`, `crop-operations.md`, `finance.md`, `scoring.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/field-work.ts`, `tools/registry/field-work-irrigation-gates.ts`, `tools/registry/observability.ts`, `tools/registry-work-orders.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/water-rights.ts`, `engine/water-operations.ts`, `engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`, `engine/crop-completion.ts`, `engine/yield.ts`, `engine/soil.ts`, `engine/observe.ts`, `engine/state/invariants-sensing-marketing-water.ts`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior findings V27-01 and V27-02 are remediated: `allowCapacityRegression` is in the buy_water_right fallback schema and `fieldWaterBudgetView` is called from `tools/registry/observability.ts`.
- Prior V27-03 is remediated: `rates` now has a typed entry in `TYPED_TOOL_ARGS`.
- F27-01 is source-derived arithmetic; no runtime irrigation outcome was probed.
