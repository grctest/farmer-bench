# Verification — conception-to-weaning farmer (v6)

## Docs read

`agent-readiness-v6/README.md`; prompt `prompts/90-conception-to-weaning-farmer.md`; root `README.md` and `CHANGELOG.md`; non-test `lat.md/` docs including `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`. Prior v3/v4 reproduction reports were read only after current-source analysis and only as leads.

## Source modules read / verified

`tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/registry/advanced-reproduction.ts`, `tools/registry/foundation.ts`, `tools/registry/markets.ts`, `tools/registry/animal-care.ts`, `engine/advanced-reproduction.ts`, `engine/livestock-ration.ts`, `engine/livestock-breeding.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-tick.ts`, `engine/livestock-nutrition.ts`, `engine/livestock-reserves.ts`, `engine/livestock-tick-helpers.ts`, `engine/livestock-growth.ts`, `engine/livestock-depth.ts`, `engine/livestock-sale-gate.ts`, `engine/care.ts`, `engine/observe-alerts.ts`, `engine/zone-observability.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `docs/reference/scripted-year-baseline.json`.

## Evidence classes used

- **source-verified** — every finding traced to a current source symbol and line.
- **committed-artifact** — reference-year figures from the committed JSON.
- **historical** — prior audit statuses used only as leads.
- No **runtime-probed** evidence is claimed.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher probe, or live model provider was run. No runtime success is claimed; no fed-versus-missed colostrum A/B was executed.

## Source-snapshot caveat

A separate parallel session is editing source under a consolidated remediation plan (A1–A16). Four v4 still-open items are visibly closed in this snapshot; any finding mapped to a plan action may change after it. Re-check live source before claiming an item remains open.

## Unresolved checks

- Whether a wean tool/state was added after this snapshot (none present here).
- Whether a fixed-seed managed-versus-neglected calf-crop NAV delta is positive (not probed).
- Whether natural service gains a seeded loss draw (not present here).
