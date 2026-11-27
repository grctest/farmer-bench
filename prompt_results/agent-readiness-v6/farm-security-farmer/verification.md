# Verification — farm-security farmer (v6)

## Docs read

`lat.md/land-water.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/events-markets.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`; root `README.md` and `CHANGELOG.md`.

## Source modules read

`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts` (symbol verification), `src/farmbench/tools/registry/farm-security.ts`, `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/core/ids.ts`.

## Evidence classes used

**source-verified** for all findings. `docs/reference/scripted-year-baseline.json` was read as a **committed-artifact** and not used as runtime proof. `agent-readiness-v4/farm-security-farmer/` was read after source analysis as a **historical** lead only.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher invocation, or live provider was run. No `lat check` was run as part of the audit.

## Caveats and unresolved checks

A parallel session is editing source under a consolidated A1–A16 plan; this is a working-tree snapshot with pending fixes treated as absent unless visible. Unresolved: runtime success of all stages, whether a seed-1 theft night actually triggers under the current event catalog, protected-versus-control NAV comparison, and whether site-targeted deterrence is a planned feature or documentation is the correct resolution. The required `lat check` validation returned `Check failed` without detail; this audit modified no `lat.md/` file, so the failure is attributed to the concurrent source-editing stream or pre-existing graph state and remains unresolved here.
