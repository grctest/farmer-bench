# Verification — honey farmer (v6)

## Documents read

- `prompts/06-honey-farmer.md` (full).
- Non-test `lat.md/*.md`, notably `livestock.md`, `enterprise-economics.md`, `livestock-systems.md`, `environmental-systems.md`, `weather.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `events-markets.md`, `marketing-channels.md`, `compliance-trade.md`, `finance.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/livestock/apiary.ts`, `tools/livestock/bees.ts`, `tools/livestock/registry-livestock-bees.ts`, `tools/livestock/registry-apiary-contracts.ts`, `tools/livestock/registry-apiary-harvest.ts`, `tools/livestock/registry-apiary-upkeep.ts`, `tools/livestock/registry-livestock-bees-actions.ts`, `tools/livestock/registry-livestock-bees-storage.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/registry/community.ts`, `tools/registry/markets.ts`, `engine/bees.ts`, `engine/apiary-quality.ts`, `engine/food-safety.ts`, `engine/apiary-booking-fee.ts`, `engine/state/invariants-foundation.ts`, `engine/state/invariants-livestock.ts`, `engine/observe-views.ts`, `engine/labor-system.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `core/ids.ts`.
- Prior `agent-readiness-v5/honey-farmer/` and `v4` consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for findings and evidence-chain rows; symbols and id-format strings confirmed in the current tree.
- **committed-artifact** for the published reference baseline.
- **historical** for reused prior IDs only after independent confirmation.
- Nothing labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No repository file outside `agent-readiness-v6/honey-farmer/` was modified.

## Source-snapshot caveat

Uncommitted `src/` changes indicate active concurrent remediation; findings reflect the working tree at read time. Re-check live source before treating them as open.

## Unresolved checks

- No fixed-seed apiary season was executed; duplicate-id crashes, withdrawal parity and terminal NAV remain unobserved here.
- Caller-controlled grade/oversupply concerns from prior audits were not re-reported without current-source confirmation beyond what is stated.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
