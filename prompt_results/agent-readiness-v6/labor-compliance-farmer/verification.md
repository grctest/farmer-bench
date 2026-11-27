# Verification — labour-compliance farmer (v6)

## Docs read

`lat.md/compliance-trade.md`, `lat.md/machinery-labor.md`, `lat.md/environmental-systems.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/community-welfare.md`, `lat.md/scoring.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`; root `README.md` and `CHANGELOG.md`.

## Source modules read

`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts` (symbol verification), `src/farmbench/tools/registry/compliance.ts`, `src/farmbench/tools/registry/labor-payroll.ts`, `src/farmbench/tools/registry/observe.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/profit-levers.ts`, `src/farmbench/tools/registry/labor-performance.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/compliance-system.ts`, `src/farmbench/engine/labor.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labour-management.ts`, `src/farmbench/engine/safety.ts`, `src/farmbench/engine/safety-system.ts`, `src/farmbench/engine/owner-exposure.ts`, `src/farmbench/engine/finance/payroll-night.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`.

## Evidence classes used

**source-verified** for all findings. `docs/reference/scripted-year-baseline.json` was read as a **committed-artifact** and not used as runtime proof. `agent-readiness-v4/labor-compliance-farmer/` was read after source analysis as a **historical** lead only; its missing-deadline finding was re-checked and not adopted because current `observe-alerts.ts` publishes both deadlines.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher invocation, or live provider was run. No `lat check` was run as part of the audit.

## Caveats and unresolved checks

A parallel session is editing source under a consolidated A1–A16 plan; this is a working-tree snapshot with pending fixes treated as absent unless visible. Unresolved: executed injury-rate change from PPE, actual double-charge magnitude on a late seed, and persona profitability after any compliance reward is added. The required `lat check` validation returned `Check failed` without detail; this audit modified no `lat.md/` file, so the failure is attributed to the concurrent source-editing stream or pre-existing graph state and remains unresolved here.
