# Stage 4 — Crew development — flower seasonal-labor farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `train_worker`, `coach_worker`, `promote_worker`, `get_worker_performance` | `tools/registry/labor-training.ts#laborTrainingToolEntries`, `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | single registrations | source-verified |
| Effective | performance | `engine/worker-performance.ts#performanceScore`, `advanceWorkerPerformanceNight` | skill gains persist and change lot value via `workerSkillFactor` | source-verified |
| Effective | morale | `engine/crew-morale.ts#moraleBand`, `#resignationRisk` | morale/resignation risk live | source-verified |

## Trace

- **Exposed / reachable:** training/coaching/promotion tools are available.
- **Executed / effective:** performance Night pass updates skill; flower lot value reflects it.
- **Settled / repeatable:** no runtime replay.

## Gaps

- No flower-specific quality/speed curve for a ramped cutter; effect is through generic skill factor.

## Verdict rationale

Crew development is source-complete and economically visible at flower settlement; qualified as source-only.
