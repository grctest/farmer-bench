# Verification — greenhouse / specialty-crop farmer (v6)

## Documents read

- `prompts/07-greenhouse-specialty-crop-farmer.md` (full).
- Non-test `lat.md/*.md`, notably `crops.md`, `crop-operations.md`, `precision-agronomy.md`, `compliance-trade.md`, `marketing-channels.md`, `weather.md`, `environmental-systems.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `engine/greenhouse-climate.ts`, `engine/protected-cultivation.ts`, `engine/transplants.ts`, `engine/postharvest.ts`, `engine/beneficials.ts`, `engine/application-constraints.ts`, `engine/market-sale-paths.ts`, `engine/specialty-contracts.ts`, `engine/state/invariants-extra.ts`, `tools/registry/greenhouse.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets-specialty.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/crop-completion.ts`.
- Prior `agent-readiness-v5/greenhouse-specialty-crop-farmer/` and `v4` consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for findings and evidence-chain rows; symbols confirmed in the current tree.
- **committed-artifact** for the published baseline.
- **historical** for reused prior IDs only after independent confirmation.
- **source-derived arithmetic** not used for profit; no runtime claim.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No repository file outside `agent-readiness-v6/greenhouse-specialty-crop-farmer/` was modified.

## Source-snapshot caveat

Uncommitted `src/` changes (e.g. `engine/market-sale-paths.ts`, `engine/markets.ts`, `tools/registry/markets-specialty.ts`) indicate active concurrent remediation; findings reflect the working tree at read time. Re-check live source before treating them as open.

## Unresolved checks

- No fixed-seed protected run was executed; payback, maturity, disease and year-boundary invariants remain unobserved here.
- Prior findings not independently confirmed in current source (e.g. pumpkin harvest implement coverage) were not re-reported.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
