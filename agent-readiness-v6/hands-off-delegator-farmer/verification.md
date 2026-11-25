# Verification — hands-off delegator farmer (v6)

## Docs read

`agent-readiness-v6/README.md`; prompt `prompts/88-hands-off-delegator-farmer.md`; root `README.md` and `CHANGELOG.md`; non-test `lat.md/` docs including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`. Prior v3/v4 and v2 large-crew reports were read only after current-source analysis and only as leads.

## Source modules read / verified

`tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/registry/delegation.ts`, `tools/registry/labor.ts`, `tools/registry/labor-performance.ts`, `tools/registry/scheduler.ts`, `engine/delegation.ts`, `engine/worker-performance.ts`, `engine/workforce.ts`, `engine/task-assignments.ts`, `engine/labor.ts`, `engine/labor-system.ts`, `engine/wellbeing-system.ts`, `engine/owner-exposure.ts`, `engine/scheduler/index.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `runner/conduct.ts`, `runner/rankability.ts`, `docs/reference/scripted-year-baseline.json`.

## Evidence classes used

- **source-verified** — every finding traced to a current source symbol and line.
- **committed-artifact** — reference-year figures from the committed JSON.
- **historical** — prior audit statuses used only as leads.
- No **runtime-probed** evidence is claimed.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher probe, or live model provider was run. All conclusions are source-only; no runtime success is claimed.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). Two v4 still-open items are visibly closed in this snapshot; any finding mapped to a plan action may change after it. Re-check live source before claiming an item remains open.

## Unresolved checks

- Whether a fixed-seed delegation counterfactual is profitable (not probed).
- Whether an autonomy read tool was added after this snapshot (not present here).
- Whether delegated cost/reassignment settlement holds across a full season (not probed).
