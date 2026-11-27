# Verification — Regenerative no-till / cover-crop crop farmer

## Documents read

Non-test `lat.md/` read directly: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `crops.md`, `crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`, `environmental-systems.md`, `enterprise-economics.md`, `scheduler.md`, `simulation.md`, `state-seams.md`, `marketing-channels.md`, `finance.md`, `scoring.md`, `invariants.md`. Root `README.md` and `CHANGELOG.md`.

## Source modules traced

`tools/registry/field-work.ts`, `tools/registry/intercropping.ts`, `tools/registry/soil-amendments.ts`, `tools/registry.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `engine/tillage-policy.ts`, `engine/crop-operations.ts`, `engine/soil.ts`, `engine/crop-nutrients.ts`, `engine/field-history.ts`, `engine/crop-quality.ts`, `engine/crop-completion.ts`, `engine/intercropping.ts`, `engine/soil-amendments.ts`, `engine/crop-plan.ts`, `engine/agronomy.ts`, `engine/scheduler/index.ts`, `engine/observe.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`.

All cited paths/symbols in this audit folder were resolved against the current source tree; no cited symbol was found stale or absent.

## Evidence classes used

- **source-verified**: registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants traces, and all current findings.
- **committed-artifact**: root README reference baseline (seeds 1-3 unprofitable) and prior report leads.
- **historical**: prior audit findings explicitly re-checked against current source and recorded as remediated where fixed.

No claim in this audit is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI run, dispatcher probe, fixed-seed 365-day run, or live model provider. `--seed 1` is a header only. Operator authorization for a dispatcher probe was not given.

## Caveats and unresolved checks

- Prior finding V22-01 (crop plan budget never reconciled) is remediated: `get_field_budget` now returns `cropPlanLedgerVariance(plan, state)`.
- F22-01 is a code-trace conclusion about memo-based attribution; no runtime variance value was probed.
- No fixed-seed regenerative run was executed; persona profitability is unproven.
