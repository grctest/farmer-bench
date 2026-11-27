# Verification — verification-ready farmer (v6)

## Docs read

`agent-readiness-v6/README.md`; prompt `prompts/86-verification-ready-farmer.md`; root `README.md` and `CHANGELOG.md`; non-test `lat.md/` docs including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `compliance-trade.md`, `enterprise-economics.md`, `scheduler.md`, `machinery-labor.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`. Prior v3/v4 verification reports were read only after current-source analysis and only as leads.

## Source modules read / verified

`tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/registry/w3-read-tools.ts`, `tools/registry/foundation.ts`, `tools/registry/scheduler.ts`, `tools/registry/scheduler-verification.ts`, `tools/registry/records.ts`, `tools/registry/labor.ts`, `tools/registry/labor-performance.ts`, `tools/registry/delegation.ts`, `tools/registry/observability.ts`, `engine/lifecycle-chains.ts`, `engine/chain-audit.ts`, `engine/events.ts`, `engine/verification.ts`, `engine/operations-log.ts`, `engine/commands.ts`, `engine/labour-management.ts`, `engine/certifications.ts`, `engine/worker-performance.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/scoring.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants-advanced-systems.ts`, `runner/conduct.ts`, `runner/rankability.ts`, `docs/reference/scripted-year-baseline.json`.

## Evidence classes used

- **source-verified** — every finding traced to a current source symbol and line.
- **committed-artifact** — reference-year figures from the committed JSON.
- **historical** — prior audit statuses used only as leads.
- No **runtime-probed** evidence is claimed.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher probe, or live model provider was run. No runtime success is claimed; the earlier light seed-1 probes recorded in v4 are treated as historical leads only.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). Many v4 still-open items are visibly closed in this snapshot; any finding mapped to a plan action may change after it. Re-check live source before claiming an item remains open.

## Unresolved checks

- Whether generic completion auto-logging was added after this snapshot (not present here).
- Whether a fixed-seed audit-active versus idle NAV delta is positive (not probed).
- Whether `get_records_status` provider schema exposes `limit` (not re-verified at schema-generation level).
