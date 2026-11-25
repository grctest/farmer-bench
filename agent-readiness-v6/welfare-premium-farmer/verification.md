# Verification — welfare-premium farmer (v6)

## Documents read

- `prompts/50-welfare-premium-farmer.md` (full).
- Non-test `lat.md/*.md` for method and implementation map, including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `livestock.md`, `livestock-systems.md`, `community-welfare.md`, `enterprise-economics.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/animal-care.ts`, `tools/registry/workforce.ts`, `tools/registry/foundation.ts`, `tools/registry/housing.ts`, `tools/registry/markets.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock-depth.ts`, `engine/livestock-welfare.ts`, `engine/care.ts`, `engine/workforce.ts`, `engine/labor-system.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-health.ts`, `engine/livestock-processing.ts`, `engine/livestock-tick.ts`, `engine/housing.ts`, `engine/housing-grazing.ts`, `engine/animal-enterprises.ts`, `engine/routine-husbandry.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `runner/dispatcher.ts`.
- Prior `agent-readiness-v4/welfare-premium-farmer/` and `agent-readiness-v3/welfare-premium-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols confirmed present in the current tree before citation.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json`; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/welfare-premium-farmer/` was modified.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). This audit reads the working tree as-is. Several v4 gaps are already closed here (housing-band welfare, converged `send_to_processing` transport, populated welfare observation, care-duty coverage callers); a finding mapped to an action may land after this snapshot. Re-verify live source before reporting any finding as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across a tick/year boundary and persona profitability remain unobserved here.
- The zero-cost reserve-credit mint is source-derived; its realized NAV impact in a full season was not probed.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
