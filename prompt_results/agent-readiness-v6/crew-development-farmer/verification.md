# Verification — crew-development farmer (v6)

## Documents read

- `prompts/55-crew-development-farmer.md` (full).
- Non-test `lat.md/*.md` for method and implementation map, including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `machinery-labor.md`, `community-welfare.md`, `environmental-systems.md`, `scheduler.md`, `finance.md`, `compliance-trade.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/workforce.ts`, `tools/registry/labor.ts`, `tools/registry/labor-training.ts`, `tools/registry/labor-performance.ts`, `tools/registry/delegation.ts`, `engine/workforce.ts`, `engine/labour-management.ts`, `engine/labour-ramp.ts`, `engine/crew-morale.ts`, `engine/worker-performance.ts`, `engine/task-assignments.ts`, `engine/delegation.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/scheduler/capacity.ts`, `engine/scheduler/work-orders.ts`, `engine/crop-completion.ts`, `engine/care.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `runner/conduct.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `runner/dispatcher.ts`.
- Prior `agent-readiness-v4/crew-development-farmer/`, `agent-readiness-v2/large-crew-multi-foreman-farmer/` and `agent-readiness/large-crew-multi-foreman-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols confirmed present in the current tree before citation.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json`; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/crew-development-farmer/` was modified.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). This audit reads the working tree as-is. Several v4 gaps are already closed here (specialty-to-quality factor, nightly reliability roll, attempt-addressed exams, resignation-risk attrition); a finding mapped to an action may land after this snapshot. Re-verify live source before reporting any finding as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across a tick/year boundary and persona profitability remain unobserved here.
- The spend-authority acres-only conclusion is source-derived; whether any delegated order carries non-zero acres was not probed.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
