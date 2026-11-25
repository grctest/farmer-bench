# Verification — crops-only farmer (v6)

## Documents read

- `prompts/03-crops-only-farmer.md` (full).
- Non-test `lat.md/*.md`, notably `crops.md`, `crop-operations.md`, `scheduler.md`, `nutrient-herd-detail.md`, `machinery-labor.md`, `weather.md`, `land-water.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tools.md`, `navigation.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/field-work.ts`, `tools/registry/scheduler.ts`, `tools/registry/storage.ts`, `tools/registry/inputs.ts`, `tools/registry/observability.ts`, `tools/registry/observe.ts`, `tools/registry/water-operations.ts`, `tools/registry/soil-amendments.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-sale-redirect.ts`, `tools/registry/logistics.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `engine/scheduler/work-orders.ts`, `engine/scheduler/index.ts`, `engine/crop-completion.ts`, `engine/crop-operations.ts`, `engine/crop-haul.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/elevator.ts`, `engine/market-sale-paths.ts`, `engine/run-config.ts`, `engine/tick.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/scoring.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`.
- Prior `agent-readiness-v5/crops-only-farmer/` and `v4` consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row; symbols confirmed present before citation.
- **committed-artifact** for published baseline/profitability flags; read, not recomputed.
- **historical** for reused prior IDs only after independent confirmation.
- Nothing labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No repository file outside `agent-readiness-v6/crops-only-farmer/` was modified.

## Source-snapshot caveat

Uncommitted `src/` changes (including `engine/market-sale-paths.ts`, `engine/markets.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry.ts`) indicate active concurrent remediation. Findings reflect the working tree at read time; re-check live source before treating them as open.

## Unresolved checks

- No fixed-seed season was executed; terminal NAV, year-boundary invariants and the haul completion path remain unobserved here.
- Limit-order Night fill and elevator settlement behavior were source-verified only, not probed.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
