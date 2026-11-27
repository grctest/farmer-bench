# Verification — Root-crop storage specialist (potatoes and sugar beets)

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `crop-operations.md`, `crops.md`, `marketing-channels.md`, `events-markets.md`, `enterprise-economics.md`, `compliance-trade.md`, `environmental-systems.md`, `weather.md`, `finance.md`, `finance-night.md`, `scoring.md`, `state-seams.md`, `invariants.md`, `scheduler.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry/storage.ts`, `tools/registry/operations.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/markets.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `engine/crop-quality.ts`, `engine/market-system.ts`, `engine/storage-logistics.ts`, `engine/crop-operations.ts`, `engine/harvest.ts`, `engine/application-constraints.ts`, `engine/drying.ts`, `engine/markets.ts`, `engine/market-sale-paths.ts`, `engine/scoring.ts`, `engine/observe.ts`, `engine/state/invariants.ts`, `catalog/data/grain-handling.json`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior finding V24-01 is remediated: `rootHoldingWindowStatus`/`rootHoldingAlerts` publish `ROOT_HOLDING_WINDOW_EXCEEDED` through observation.
- The second root-shrink path is closed: `market-system.ts` skips root weight units and credits agronomy Night as single writer.
- F24-01 is a code-trace conclusion; no runtime storage decay was probed.
