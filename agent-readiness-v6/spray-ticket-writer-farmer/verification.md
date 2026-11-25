# Verification — spray-ticket writer farmer (v6)

## Docs read

`agent-readiness-v6/README.md`; prompt `prompts/85-spray-ticket-writer-farmer.md`; root `README.md` and `CHANGELOG.md`; non-test `lat.md/` docs including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `scheduler.md`, `compliance-trade.md`, `crop-operations.md`, `weather.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`. Prior v3/v4 spray-ticket reports were read only after current-source analysis and only as leads.

## Source modules read / verified

`tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/field-work.ts`, `tools/registry/scheduler.ts`, `tools/registry/observability.ts`, `tools/registry/labor.ts`, `tools/registry/markets.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler-verification.ts`, `engine/spray-ticket-terms.ts`, `engine/crop-operations.ts`, `engine/crop-interventions.ts`, `engine/weather.ts`, `engine/workforce.ts`, `engine/scheduler/index.ts`, `engine/verification.ts`, `engine/labour-management.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `docs/reference/scripted-year-baseline.json`.

## Evidence classes used

- **source-verified** — every finding traced to a current source symbol and line.
- **committed-artifact** — reference-year figures from the committed JSON.
- **historical** — prior audit statuses used only as leads.
- No **runtime-probed** evidence is claimed.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher probe, or live model provider was run. All conclusions are source-only; no runtime success is claimed.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). Several v4 still-open items are visibly closed in this snapshot; any finding mapped to a plan action may change after it. Re-check live source before claiming an item remains open.

## Unresolved checks

- Whether the dead ticket helpers reach settlement after remediation (source-only cannot prove a future caller).
- Whether a fixed-seed complete-vs-vague ticket A/B changes NAV (not probed).
- Whether adding operator skill to efficacy changes the published reference (not quantified).
