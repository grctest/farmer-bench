# Verification — ration / FCR farmer (v6)

## Documents read

- `prompts/49-ration-fcr-farmer.md` (full).
- Non-test `lat.md/*.md` for method and implementation map, including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `crops.md`, `weather.md`, `finance.md`, `finance-night.md`, `scheduler.md`, `environmental-systems.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/foundation.ts`, `tools/registry/field-work.ts`, `tools/registry/inputs.ts`, `tools/registry/infrastructure.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/livestock-ration.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-tick.ts`, `engine/livestock-reserves.ts`, `engine/livestock-nutrition.ts`, `engine/livestock-depth.ts`, `engine/livestock-health.ts`, `engine/calibrated-livestock.ts`, `engine/livestock-growth.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.
- Prior `agent-readiness-v4/ration-fcr-farmer/` and `agent-readiness-v3/ration-fcr-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols were confirmed present in the current tree by direct read or export search before citation.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json`; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/ration-fcr-farmer/` was modified.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). This audit reads the working tree as-is. Several v4 gaps are already closed here (day-1 starter reserves in `buyLivestock`, nutrition fields and biosecurity alerts in observation, schema arg keys); a finding mapped to an action may land after this snapshot. Re-verify live source before reporting any finding as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across a tick/year boundary and persona profitability remain unobserved here.
- The declarative-vs-physical ration claim is source-derived; whether a provider actually declares multi-component rations in a season was not probed.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
