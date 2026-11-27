# Verification — preventive herd-health farmer

## Documents and source read

- Prompt: `prompts/48-preventive-herd-health-farmer.md` (full).
- Design docs: non-test `lat.md/` inventory and `lat.md/agent-readiness.md`; root `README.md` and `CHANGELOG.md` consulted.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/herd-health.ts` (`herdHealthToolEntries`, default `operatorSkill` :67), `src/farmbench/tools/registry/animal-care.ts` (`animalCareToolEntries`), `src/farmbench/tools/registry/herd-work.ts` (:52-70), `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/tools/registry/observe.ts`, `src/farmbench/tools/livestock/livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/providers/prompt.ts` (`CORE_TOOL_ARGUMENTS` :117-135), `src/farmbench/engine/herd-health-programme.ts` (`scheduleHealthProgramme`, `runHealthDiagnostic` :135-224, `HEALTH_TASKS` :22-47, `taskIsDue` :269, `dueHealthTasks` :301, `herdHealthAlerts`, `healthProgrammeCoverage`), `src/farmbench/engine/livestock-disease.ts` (`vaccinateHerd` :210-238, `vaccinationCoverageFor` :46-64, `programmeCoveragePct` :112, coverage consumer :179-181, `advanceHerdDisease`), `src/farmbench/engine/vaccine-efficacy.ts` (`vaccineEfficacy`), `src/farmbench/engine/herd-work.ts` (`advanceHerdWorkNight` :419-446, `herdWorkFor` :86-93, `herdWorkAlerts` :454), `src/farmbench/engine/labor-system.ts` (`runNightDomainPasses`), `src/farmbench/engine/livestock-health.ts` (`healthCoverageRiskFactor` :136), `src/farmbench/engine/care.ts` (`recordCareTask`, `careStatus`, `herdIsNeglected`), `src/farmbench/engine/livestock-sale-gate.ts` (`livestockSaleGate`), `src/farmbench/engine/observe.ts` (`buildObservation`), `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`.

## Evidence classes used

- **source-verified** for registry, handler, diagnostic, cold-chain, coverage and care claims, including the unwired `taskIsDue`, default skill and synthetic fridge.
- **committed-artifact** for published profitability flags.
- **historical** for prior v4 material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, dispatcher probes, or live providers were executed. No seed/ruleset/opening scenario was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check before treating PHH-4/6/8/11/12 as open.
- Diagnosis-result downstream effects, full-year disease/quarantine deltas and persona economics remain unresolved without a runtime probe.
