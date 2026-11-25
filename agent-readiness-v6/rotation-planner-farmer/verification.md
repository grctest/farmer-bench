# Verification — rotation-planner farmer (v6)

## Docs read

`agent-readiness-v6/README.md`; prompt `prompts/89-rotation-planner-farmer.md`; root `README.md` and `CHANGELOG.md`; non-test `lat.md/` docs including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `land-water.md`, `crops.md`, `crop-operations.md`, `spatial-realism.md`, `spatial-internals.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`. Prior v3/v4 rotation reports were read only after current-source analysis and only as leads.

## Source modules read / verified

`tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/registry/field-work.ts`, `tools/registry/farm-plan.ts`, `tools/registry/observability.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-zones.ts`, `engine/crop-plan.ts`, `engine/farm-plan.ts`, `engine/field-history.ts`, `engine/crop-zones.ts`, `engine/crop-quality.ts`, `engine/yield.ts`, `engine/agronomy.ts`, `engine/crop-completion.ts`, `engine/harvest.ts`, `engine/scheduler/index.ts`, `engine/market-sale-paths.ts`, `engine/observe.ts`, `engine/zone-observability.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `docs/reference/scripted-year-baseline.json`.

## Evidence classes used

- **source-verified** — every finding traced to a current source symbol and line.
- **committed-artifact** — reference-year figures from the committed JSON.
- **historical** — prior audit statuses used only as leads.
- No **runtime-probed** evidence is claimed.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher probe, or live model provider was run. All conclusions are source-only; no runtime success is claimed.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). Three v4 still-open items are visibly closed in this snapshot; any finding mapped to a plan action may change after it. Re-check live source before claiming an item remains open.

## Unresolved checks

- Whether a rotation readout tool was added after this snapshot (none present here).
- Whether a fixed-seed diverse-versus-tight NAV delta is positive (not probed).
- Whether zone history writing is present under another symbol (not found here).
