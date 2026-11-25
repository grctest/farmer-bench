# Verification — feed-hazard auditor farmer (v6)

## Docs read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/land-water.md`, `lat.md/environmental-systems.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`; root `README.md` and `CHANGELOG.md`.

## Source modules read

`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts` (symbol verification), `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/tools/registry/storage.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/tools/registry/observe.ts`, `src/farmbench/tools/registry/profit-levers.ts`, `src/farmbench/engine/livestock-depth.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-health.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-tick-helpers.ts`, `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/zone-observability.ts`, `src/farmbench/engine/state/invariants.ts`.

## Evidence classes used

**source-verified** for every finding and gate. The published `docs/reference/scripted-year-baseline.json` was read as a **committed-artifact** and is not used as proof of current runtime behavior. `agent-readiness-v4/feed-hazard-auditor-farmer/` was read after current-source analysis and used only as a **historical** lead; its probe claims were not adopted.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher invocation, or live model provider was run. No `lat check` was run as part of the audit (no `lat.md/` file was modified).

## Caveats and unresolved checks

A parallel session is editing source under a consolidated A1–A16 remediation plan; this audit is a snapshot of the working tree at audit time and assumes no pending fix landed unless it was visible in the cited lines. Findings mapped to A-actions may be closed later. Unresolved: runtime success of every stage, the 365-day screen-vs-hazard NAV A/B, persona profitability, cross-year persistence under an executed season, and whether the notice cap drops the hazard notice on busy days. The required `lat check` validation returned `Check failed` without detail; this audit modified no `lat.md/` file, so the failure is attributed to the concurrent source-editing stream or pre-existing graph state and remains unresolved here.
