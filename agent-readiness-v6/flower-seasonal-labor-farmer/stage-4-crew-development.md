# Stage 4 — Crew development (flower seasonal-labor)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `train_worker`, `coach_worker`, `promote_worker`, `get_worker_performance`; trace `performanceScore`, `advanceWorkerPerformanceNight`, `moraleBand`, `resignationRisk`; verify skill gains change cutting quality or speed and morale has a live effect.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries:22` (`train_worker`, `coach_worker`, `promote_worker`); `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries:19` | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `worker_id`/`skill` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Worker id validated. |
| Handler | `src/farmbench/engine/labour-management.ts#trainWorker:514`; `src/farmbench/engine/worker-performance.ts#performanceScore:52` | source-verified | Training/performance live. |
| Engine mutation | `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight:232`; `src/farmbench/engine/crew-morale.ts#moraleBand:5`, `#resignationRisk:12` | source-verified | Night performance and morale live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight:232` | source-verified | Night pass runs. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Worker bounds. |
| Observation | `src/farmbench/tools/registry/labor-performance.ts:19`; `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection:2194` | source-verified | Performance/ramp visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Training cost posts cash. |

## Positive path

Crew development is real: `trainWorker:514` raises skill, `performanceScore:52` and `advanceWorkerPerformanceNight:232` persist nightly performance, `moraleBand:5` and `resignationRisk:12` model morale and attrition, and training costs post cash (`postLedgerEntry:141`). The seam is squarely live for supported work.

## Negative / guard path

Skill gains cannot change cutting quality or speed because no cut work order consumes `performanceScore:52`/`workerSkillFactor:1114` (Stage 3). Morale and resignation risk have no flower-cut consequence — they affect generic worker state only. The persona's whole edge ("a hired, ramped, fatigued, certified cutter changes cut outcomes") is therefore unsupported even though the underlying people mechanics work.

## Findings

- **FL-04 (Critical):** wire `performanceScore:52`/`workerSkillFactor:1114` into the new cut settlement — see [findings-and-fixes.md](findings-and-fixes.md).
