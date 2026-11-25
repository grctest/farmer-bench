# Verification — herd-work-day farmer (v6)

## Documents read

- `prompts/54-herd-work-day-farmer.md` (full).
- Non-test `lat.md/*.md` for method and implementation map, including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `machinery-labor.md`, `land-water.md`, `finance.md`, `scheduler.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not read as design docs.
- `README.md`, `CHANGELOG.md`.
- Current source modules read/traced: `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/herd-work.ts`, `tools/registry/foundation.ts`, `tools/registry/animal-care.ts`, `tools/registry/herd-health.ts`, `engine/herd-work.ts`, `engine/vaccine-efficacy.ts`, `engine/herd-health-programme.ts`, `engine/labor-system.ts`, `engine/livestock-breeding.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-health.ts`, `engine/livestock-depth.ts`, `engine/livestock-reserves.ts`, `engine/livestock-tick.ts`, `engine/livestock-tick-helpers.ts`, `engine/scheduler/capacity.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/realism-contracts.ts`, `runner/dispatcher.ts`.
- Prior `agent-readiness-v4/herd-work-day-farmer/` and `agent-readiness-v3/herd-work-day-farmer/` were consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for every finding and evidence-chain row: symbols confirmed present in the current tree before citation.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json`; read, not recomputed.
- **historical** for prior-audit finding IDs reused only after independent confirmation.
- No claim is labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe, file-diff probe or live model provider was run. No repository file outside `agent-readiness-v6/herd-work-day-farmer/` was modified.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). This audit reads the working tree as-is. Several v4 gaps are already closed here (due-day/capacity completion gate, BCS seeding, always-on cold chain, weight/fridge reads); a finding mapped to an action may land after this snapshot. Re-verify live source before reporting any finding as open.

## Unresolved checks

- No fixed-seed dispatcher run was executed, so terminal state, invariants across a tick/year boundary and persona profitability remain unobserved here.
- Whether a scheduler work order would change muster completion in a real season was not probed; the booking-record conclusion is source-derived.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
