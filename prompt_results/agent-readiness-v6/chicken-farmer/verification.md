# Verification — chicken farmer (v6)

## Documents read

- `prompts/01-chicken-farmer.md` (full).
- Non-test `lat.md/*.md` read for method and implementation map, with special attention to `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `machinery-labor.md`, `compliance-trade.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/poultry.ts`, `tools/registry/animal-care.ts`, `tools/registry/markets.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/poultry.ts`, `engine/species-husbandry.ts`, `engine/care.ts`, `engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/livestock-tick-helpers.ts`, `engine/labor-system.ts`, `engine/livestock-sale-gate.ts`, `engine/food-safety.ts`, `engine/observe-views.ts`, `engine/scoring.ts`, `engine/state/invariants-livestock.ts`.
- Prior `agent-readiness-v5/chicken-farmer/` and `agent-readiness-v4/chicken-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols were confirmed present in the current tree by direct read or export search before citation.
- **committed-artifact** for the published reference baseline and profitability flags; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/chicken-farmer/` was modified.

## Source-snapshot caveat

`git status` showed uncommitted `src/` changes and a new `src/farmbench/engine/enabling-tool-integrity.ts`, consistent with the concurrent A1–A16 remediation stream. This audit reads the working tree as-is; a fix mapped to an action may land after this snapshot. All current-source findings must be re-verified before being reported as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across a tick/year boundary and persona profitability remain unobserved here.
- The haul/limit-order and honey/chicken outlet parity questions were not probed at runtime; outlet parity conclusions are source-verified only.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
