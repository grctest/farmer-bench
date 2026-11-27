# Verification — manure and nutrient-plan farmer (v6)

## Documents read

- `prompts/52-manure-nutrient-plan-farmer.md` (full).
- Non-test `lat.md/*.md` for method and implementation map, including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `environmental-systems.md`, `compliance-trade.md`, `crops.md`, `livestock-systems.md`, `finance.md`, `finance-night.md`, `invariants.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/compliance.ts`, `tools/registry/manure.ts`, `tools/registry/manure-storage.ts`, `tools/registry/soil-amendments.ts`, `tools/registry/observe.ts`, `tools/registry/observability.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/manure-management.ts`, `engine/manure-storage.ts`, `engine/manure-application.ts`, `engine/compliance.ts`, `engine/soil-amendments.ts`, `engine/automation-effects.ts`, `engine/finance-system.ts`, `engine/finance/lending-night.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/manure-invariants.ts`, `engine/state/invariants-extra.ts`, `catalog/data/animals/animals.json`, `runner/dispatcher.ts`.
- Prior `agent-readiness-v4/manure-nutrient-plan-farmer/` and `agent-readiness-v3/manure-nutrient-plan-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols confirmed present in the current tree before citation.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json`; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/manure-nutrient-plan-farmer/` was modified.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). This audit reads the working tree as-is. The v4 free-registration gap is already closed here (priced registration); a finding mapped to an action may land after this snapshot. Re-verify live source before reporting any finding as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across a tick/year boundary and persona profitability remain unobserved here.
- The MMP-unreachability conclusion is source-derived from catalog capacities and herd caps; no purchase probe was run.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
