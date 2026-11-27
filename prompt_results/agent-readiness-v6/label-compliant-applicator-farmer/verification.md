# Verification — label-compliant applicator farmer (v6)

## Docs read

`agent-readiness-v6/README.md`; prompt `prompts/84-label-compliant-applicator-farmer.md`; root `README.md` and `CHANGELOG.md`; non-test `lat.md/` docs including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `scheduler.md` and `validity-evidence.md` (lead sections). Prior `agent-readiness-v3`/`v4` label-applicator reports were read only after current-source analysis and only as leads.

## Source modules read / verified

`tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/registry/w3-read-tools.ts`, `tools/registry/field-work.ts`, `tools/registry/field-work-resistance.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry-work-order-zones.ts`, `tools/work-order-label-checks.ts`, `tools/work-order-planning.ts`, `engine/application-constraints.ts`, `engine/crop-operations.ts`, `engine/crop-interventions.ts`, `engine/community.ts`, `engine/agronomy.ts`, `engine/weather.ts`, `engine/verification.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/compliance.ts`, `engine/scheduler/index.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `tools/registry/documents.ts`, `docs/reference/scripted-year-baseline.json`.

## Evidence classes used

- **source-verified** — every finding was traced to a current source symbol and line.
- **committed-artifact** — reference-year baseline figures were read from the committed JSON.
- **historical** — prior audit statuses used only as leads.
- No **runtime-probed** evidence is claimed.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher probe, or live model provider was run for this audit. All conclusions are source-only; no runtime success is claimed.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). Findings marked closed here are visibly present in the current working tree, but a finding mapped to a plan action may be changed after this snapshot. Downstream consumers must re-check live source before claiming any item remains open. Several v4 still-open items are already fixed in this snapshot.

## Unresolved checks

- Whether a fixed-seed, label-clean 365-day persona run reaches terminal state profitably (not probed).
- Whether extending the blocking set changes the published reference-year NAV (source-only cannot quantify).
- Whether catalog SKUs all have complete label rows (a `catalog check` was not run).
