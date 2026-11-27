# Verification — cow farmer (v6)

## Documents read

- `prompts/02-cow-farmer.md` (full).
- Non-test `lat.md/*.md`, notably `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `crops.md`, `environmental-systems.md`, `compliance-trade.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`. No `lat.md/tests/**` or `.cache/**` design docs.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `tools/registry/animal-care.ts`, `tools/registry/compliance.ts`, `tools/registry/manure.ts`, `tools/registry/manure-storage.ts`, `tools/registry/foundation.ts`, `tools/registry/herd-health.ts`, `tools/registry/advanced-reproduction.ts`, `tools/registry/observability.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock-depth.ts`, `engine/dairy-operations.ts`, `engine/calibrated-livestock.ts`, `engine/livestock-breeding.ts`, `engine/advanced-reproduction.ts`, `engine/herd-health-programme.ts`, `engine/livestock-ration.ts`, `engine/livestock-growth.ts`, `engine/livestock-reserves.ts`, `engine/forage.ts`, `engine/manure-management.ts`, `engine/manure-application.ts`, `engine/manure-storage.ts`, `engine/livestock-sale-gate.ts`, `engine/livestock-tick.ts`, `engine/livestock.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/scoring.ts`, `engine/state/manure-invariants.ts`, `engine/state/invariants-livestock.ts`.
- Prior `agent-readiness-v5/cow-farmer/` and `v4` consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for all stage rows and findings; each cited symbol was confirmed to exist in the current tree.
- **committed-artifact** for published NAV/profitability flags and the reference baseline; read, not recomputed.
- **historical** for reused prior finding IDs only after independent re-confirmation.
- Nothing labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No repository file outside `agent-readiness-v6/cow-farmer/` was modified.

## Source-snapshot caveat

Uncommitted `src/` changes (including `engine/markets.ts`, `tools/registry/animal-care.ts`, `engine/observe-alerts.ts`, `engine/profit-opportunities.ts` and a new `engine/enabling-tool-integrity.ts`) indicate active concurrent remediation. Findings reflect the working tree at read time; re-check live source before treating them as open.

## Unresolved checks

- No fixed-seed dairy/beef season was executed; calving timing, tank dumps, terminal NAV and year-boundary invariants are unobserved here.
- The required ambient 4.1 °C/tick capacity is inferred from the passive-gain constants, not measured at runtime.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
