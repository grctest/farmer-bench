# Verification — acreage-report and spot-check farmer (v6)

## Docs read

`agent-readiness-v6/README.md`; prompt `prompts/91-acreage-report-spot-check-farmer.md`; root `README.md` and `CHANGELOG.md`; non-test `lat.md/` docs including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `information-programs.md`, `land-water.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`. Prior v2/v3/v4 acreage/certified-organic reports were read only after current-source analysis and only as leads.

## Source modules read / verified

`tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/registry/finance.ts`, `tools/registry/finance-filings.ts`, `tools/registry/programs.ts`, `tools/registry/leases.ts`, `engine/programs.ts`, `engine/fsa.ts`, `engine/calibrated-finance.ts`, `engine/finance/compliance-night.ts`, `engine/finance/lending-night.ts`, `engine/finance/transfers-night.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `docs/reference/scripted-year-baseline.json`.

## Evidence classes used

- **source-verified** — every finding traced to a current source symbol and line.
- **committed-artifact** — reference-year figures from the committed JSON.
- **historical** — prior audit statuses used only as leads.
- No **runtime-probed** evidence is claimed.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher probe, or live model provider was run. All conclusions are source-only; no runtime success is claimed; no filing-to-payment-day A/B was executed.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). Five v4 still-open items are visibly closed in this snapshot; any finding mapped to a plan action may change after it. Re-check live source before claiming an item remains open.

## Unresolved checks

- Whether a fixed-seed filing-accuracy NAV delta is positive (not probed).
- Whether a program-specific invariant exists under another module (none found here).
- Whether the signup window is enforced outside the readout (not present here).
