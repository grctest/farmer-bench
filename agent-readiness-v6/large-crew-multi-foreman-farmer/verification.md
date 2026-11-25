# Verification — large-crew multi-foreman farmer (v6)

## Documents read

- `prompts/05-large-crew-multi-foreman-farmer.md` (full).
- Non-test `lat.md/*.md`, notably `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `runner-internals.md`, `runner-scripts.md`, `compliance-trade.md`, `environmental-systems.md`, `crops.md`, `livestock.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `engine/delegation.ts#orgChart`, `#OWNER_SPAN_OF_CONTROL`, `#FOREMAN_SPAN_OF_CONTROL`, `#FOREMAN_TASK_ALLOWLIST`, `#assertOrgHierarchy`, `#assignReport`, `#delegateWorkOrder`, `#advanceDelegationNight`, `#delegationView`; `tools/registry/delegation.ts`, `tools/registry/labor.ts`, `tools/registry/workforce.ts`, `tools/registry/compliance.ts`, `tools/registry/labor-payroll.ts`, `tools/registry/labor-performance.ts`, `engine/labour-management.ts`, `engine/crew-morale.ts`, `engine/worker-performance.ts`, `engine/task-assignments.ts`, `engine/workforce.ts`, `engine/labor.ts`, `engine/labour-compliance.ts`, `engine/finance/payroll-night.ts`, `engine/scheduler/capacity.ts`, `engine/scheduler/index.ts`, `engine/labor-system.ts`, `engine/state/invariants-extra.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `runner/conduct.ts`, `core/ids.ts`.
- Prior `agent-readiness-v5/large-crew-multi-foreman-farmer/` and `v4` consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for findings and evidence-chain rows; symbols confirmed in the current tree.
- **committed-artifact** for the published baseline.
- **historical** for reused prior IDs only after independent confirmation.
- Nothing labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No repository file outside `agent-readiness-v6/large-crew-multi-foreman-farmer/` was modified.

## Source-snapshot caveat

Uncommitted `src/` changes indicate active concurrent remediation; findings reflect the working tree at read time. Re-check live source before treating them as open.

## Unresolved checks

- No fixed-seed crew season was executed; delegation crash, payroll totals and terminal NAV remain unobserved here.
- Prior findings now closed in current source (e.g. arbitrary certification, duplicate advanced-system registration) were not re-reported.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
