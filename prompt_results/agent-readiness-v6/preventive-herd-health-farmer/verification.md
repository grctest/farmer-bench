# Verification - preventive herd health

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `42` (recorded setup; no run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | "standard diversified farm" via `buildStartingState` |
| Horizon | 365 days |
| Date of audit | 2026-12-13 |

## Evidence classes

- **source-verified** - read from current source at the cited symbol (all findings).
- **committed-artifact** - dated repo artifacts read but not treated as current proof (prior reports).
- **runtime-probed** - none. No fixed-seed dispatcher probe was authorized; runtime behavior is **not re-probed**.
- **historical** - prior reports in this folder (PHH-8, PHH-11) consulted after the source pass, for ID preservation only.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:787`, `mutationToolArgKeys:347-368`, `availableToolsForState:955-979`, `providerVisibleTools:986-988`, `exportToolSchemas:1052-1114`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303-331`, `fallbackArgKeysFor:1411-1430`), `src/farmbench/tools/registry-types.ts` (`normalizeToolArgKeys:358-406`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286-351`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`).
- Herd health: `src/farmbench/tools/registry/herd-health.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/vaccine-efficacy.ts`, `src/farmbench/engine/routine-husbandry.ts`, `src/farmbench/tools/registry/herd-work.ts`.
- Disease/coverage/sale: `src/farmbench/engine/livestock-disease.ts`, `livestock-tick.ts:1107-1137`, `livestock-health.ts`, `livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`.
- Care/vet routes: `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/engine/care.ts`, `src/farmbench/engine/livestock/call-vet.ts`.
- State/invariants: `src/farmbench/engine/state/herd-state.ts`, `state/invariants.ts`, `state/invariants-extra.ts:1060-1065`.
- Docs: `lat.md/livestock-systems.md`, `livestock.md`, `community-welfare.md`, `compliance-trade.md`, `land-water.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- Registration, phase, availability and prerequisite of `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `manage_herd_work`.
- Programme scheduling/rescheduling, due arithmetic, cap, alerts, farm-wide coverage.
- Diagnostic skill authority, seeded results, charges, care stamps, SCC/mastitis branch, and the absence of consumers for the other results.
- Vaccination routing across three tools, efficacy handling, min-interval behavior and RNG streams.
- Cold-chain Night pass, warming/excursion/efficacy arithmetic and the absence of recovery.
- Per-herd versus farm-wide coverage and the live disease caller.
- Sale gate reading disease state rather than coverage.

## Not verified in this batch

- Any runtime behavior (dispatcher acceptance, seeded disease frequency, 365-day economics) - **not re-probed**.
- No test suite or check chain was run (workspace rules); test files were not executed.
- `lat check` was not run; no `lat.md/` edits were made.

## Queries run

- `lat search` -> no results (no semantic key); direct reads and `grep` for `scheduleHealthProgramme`, `runHealthDiagnostic`, `taskIsDue`, `dueHealthTasks`, `herdHealthAlerts`, `healthProgrammeCoverage`, `programmeCoveragePct`, `advanceHerdDisease`, `vaccinateHerd`, `vaccinationCoverageFor`, `vaccineEfficacy`, `advanceHerdWorkNight`, `checkVaccineFridge`, `callVetLivestock`, `healthCoverageRiskFactor`.
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` (data inspection only).

## Environment limitations

- None observed: the workspace mount was readable; no EIO retries were needed.
- Semantic search unavailable (no API key); tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-scheduling.md`, `03-diagnostics.md`, `04-vaccination.md`, `05-cold-chain.md`, `06-coverage.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.
