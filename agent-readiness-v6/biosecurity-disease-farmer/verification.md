# Verification — biosecurity and reportable-disease farmer (v6)

## Documents read

- `prompts/53-biosecurity-disease-farmer.md` (full).
- Non-test `lat.md/*.md` for method and implementation map, including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `compliance-trade.md`, `finance.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/foundation.ts`, `tools/registry/animal-care.ts`, `tools/registry/herd-health.ts`, `tools/registry/predation.ts`, `tools/registry/markets.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/livestock-disease.ts`, `engine/livestock-cohorts.ts`, `engine/livestock-reportable.ts`, `engine/livestock-movements.ts`, `engine/livestock-health.ts`, `engine/livestock-sale-gate.ts`, `engine/livestock-detail-tick.ts`, `engine/livestock-tick.ts`, `engine/predation.ts`, `engine/compliance.ts`, `engine/labor-system.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, `runner/dispatcher.ts`.
- Prior `agent-readiness-v4/biosecurity-disease-farmer/` and `agent-readiness-v3/biosecurity-disease-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols confirmed present in the current tree before citation.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json`; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/biosecurity-disease-farmer/` was modified.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). This audit reads the working tree as-is. Several v4 gaps are already closed here (vaccine coverage pathogen/expiry matching, populated standstill observation, unified sale gate, engine-owned indemnity); a finding mapped to an action may land after this snapshot. Re-verify live source before reporting any finding as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across a tick/year boundary and persona profitability remain unobserved here.
- Whether a caller can shorten a standstill in a real season was not probed; the conclusion is source-derived from `orderStandstill` and the followup argument flow.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
