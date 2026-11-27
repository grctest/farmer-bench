# Verification — Forage and hay enterprise farmer

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `crops.md`, `crop-operations.md`, `livestock-systems.md`, `livestock.md`, `information-programs.md`, `weather.md`, `environmental-systems.md`, `scheduler.md`, `simulation.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `scoring.md`, `state-seams.md`, `invariants.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry-work-order-forage.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/markets.ts`, `runner/dispatcher.ts`, `engine/forage.ts`, `engine/forage-constants.ts`, `engine/crop-operations.ts`, `engine/scheduler/index.ts`, `engine/labor-system.ts`, `engine/certifications.ts`, `engine/livestock-nutrition.ts`, `engine/markets.ts`, `engine/storage-logistics.ts`, `engine/lender.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior finding V23-01 is remediated: `manage_forage action=status` now publishes `bands.crops` (eligible FORAGE_CROPS) and `bands.storage` plus `labTurnaroundDays`.
- F23-01 is a code-trace conclusion; no runtime premium value was probed.
- No fixed-seed forage run was executed; persona profitability is unproven.
