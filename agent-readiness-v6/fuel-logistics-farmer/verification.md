# Verification — fuel-logistics farmer (v6)

## Docs read

`lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/events-markets.md`, `lat.md/environmental-systems.md`, `lat.md/land-water.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`; root `README.md` and `CHANGELOG.md`.

## Source modules read

`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts` (symbol verification), `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/engine/fuel-pricing.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/input-market.ts`, `src/farmbench/engine/supply-shocks.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/core/ids.ts`.

## Evidence classes used

**source-verified** for all findings. `docs/reference/scripted-year-baseline.json` was read as a **committed-artifact** and not used as runtime proof. `agent-readiness-v4/fuel-logistics-farmer/` was read after source analysis as a **historical** lead only; stale v4 claims about gross-vs-discounted affordability were re-checked and not adopted because current source charges the discounted cost.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher invocation, or live provider was run. No `lat check` was run as part of the audit.

## Caveats and unresolved checks

A parallel session is editing source under a consolidated A1–A16 plan; this is a working-tree snapshot with pending fixes treated as absent unless visible. Unresolved: runtime magnitude of the price divergence, whether a fuel observation view exists after the concurrent edits, and persona profitability after pricing parity. The required `lat check` validation returned `Check failed` without detail; this audit modified no `lat.md/` file, so the failure is attributed to the concurrent source-editing stream or pre-existing graph state and remains unresolved here.
