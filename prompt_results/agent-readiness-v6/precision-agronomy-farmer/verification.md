# Verification — precision-agronomy farmer (v6)

## Documents read

- `prompts/08-precision-agronomy-farmer.md` (full).
- Non-test `lat.md/*.md`, notably `precision-agronomy.md`, `information-programs.md`, `crops.md`, `weather.md`, `spatial-realism.md`, `spatial-internals.md`, `land-water.md`, `compliance-trade.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `finance.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry/info-economy.ts`, `tools/registry/info-advice.ts`, `tools/registry/info-value.ts`, `tools/registry/letters.ts`, `tools/registry/imagery.ts`, `tools/registry/observability-variable-rate.ts`, `tools/registry/field-work.ts`, `tools/registry/wildlife.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/markets.ts`, `tools/registry/market-channels.ts`, `engine/info-sensors.ts`, `engine/info-subscriptions.ts`, `engine/info-network.ts`, `engine/soil-test.ts`, `engine/soil-variable-rate.ts`, `engine/imagery.ts`, `engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`, `engine/beneficials.ts`, `engine/wildlife.ts`, `engine/pests.ts`, `engine/application-constraints.ts`, `engine/strip-trials.ts`, `engine/enabling-tool-integrity.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/profit-opportunities.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`.
- Prior `agent-readiness-v4/precision-agronomy-farmer/` and `v3` consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for findings and evidence-chain rows; symbols confirmed in the current tree, including callers of the new integrity module.
- **committed-artifact** for the published baseline/profitability flags.
- **historical** for reused prior IDs only after independent confirmation.
- Nothing labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No repository file outside `agent-readiness-v6/precision-agronomy-farmer/` was modified.

## Source-snapshot caveat

Uncommitted `src/` changes and the new `engine/enabling-tool-integrity.ts` indicate active concurrent remediation; findings reflect the working tree at read time. Re-check live source before treating them as open.

## Unresolved checks

- No fixed-seed information-driven season was executed; imagery rejection payloads, enabling-tool validation and ROI remain unobserved here.
- Several prior findings closed in current source (e.g. `get_management_zones`, per-zone VRI settlement, strip-trial night settlement) were not re-reported.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
