# Verification — tax-aware farmer (v6)

## Documents read

- `prompts/51-tax-aware-farmer.md` (full).
- Non-test `lat.md/*.md` for method and implementation map, including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `finance.md`, `finance-night.md`, `machinery-labor.md`, `land-water.md`, `scoring.md`, `invariants.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/finance.ts`, `tools/registry/finance-tax.ts`, `tools/registry/finance-filings.ts`, `tools/registry/observe.ts`, `tools/registry/observability.ts`, `tools/registry/machinery.ts`, `tools/registry/structures.ts`, `tools/registry/leases.ts`, `tools/registry/inputs.ts`, `engine/calibrated-finance.ts`, `engine/tax.ts`, `engine/property-tax.ts`, `engine/parcel-transfers.ts`, `engine/finance-system.ts`, `engine/finance/tax-audit-night.ts`, `engine/finance/obligations-night.ts`, `engine/finance/lending-night.ts`, `engine/financial-lifecycle.ts`, `engine/ledger.ts`, `engine/financial-report.ts`, `engine/farm-plan.ts`, `engine/scoring.ts`, `engine/observe-alerts.ts`, `season/attempt.ts`, `scripts/unused-exports-baseline.json`, `runner/dispatcher.ts`.
- Prior `agent-readiness-v4/tax-aware-farmer/` and `agent-readiness-v3/tax-aware-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols confirmed present in the current tree before citation.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json`; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/tax-aware-farmer/` was modified.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). This audit reads the working tree as-is. Several v4 gaps are already closed here (day-300 filing window, once-per-year guard, unsupported-deduction assessment, `capital_gains` account); a finding mapped to an action may land after this snapshot. Re-verify live source before reporting any finding as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across the filing night/year boundary and persona profitability remain unobserved here.
- Whether `recordedPurchaseBasisCents` can be nonzero through an untraced state injection was not probed; the no-caller conclusion is source-derived.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
