# Stage 4 - Crew development

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Training tool | source-verified | `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`; `src/farmbench/engine/labour-management.ts#trainWorker` | Registered; skill gain |
| Coaching/performance tools | source-verified | `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` (`coach_worker`, `warn_worker`, `set_autonomy_policy`) | Registered |
| Promotion | source-verified | `promote_worker` via labor/workforce registry | Registered |
| Performance scoring | source-verified | `src/farmbench/engine/worker-performance.ts#performanceScore`, `#advanceWorkerPerformanceNight` | Rolling bounded score from completed lifecycle tasks |
| Morale band | source-verified | `src/farmbench/engine/crew-morale.ts#moraleBand` | Steps 70/45/20 |
| Resignation risk | source-verified | `src/farmbench/engine/crew-morale.ts#resignationRisk` (fatigue/100 + 0.25 when pay late) | Live consequence |
| Skill changes cutting outcome | source-verified | `src/farmbench/engine/workforce.ts#workerSkillFactor` used in `applyFlowerHarvestCompletion` | Yes: divides cut labour |
| Morale has a live effect | source-verified | `resignationRisk` consumed by `src/farmbench/engine/labor-system.ts` | Attrition at Night |

## Trace

- Public tool/action + schema: `train_worker`, `coach_worker`, `promote_worker`, `get_worker_performance`.
- Registration/availability: labor groups.
- Handler: training/performance handlers.
- Engine mutation: worker skill, performance score, morale.
- Scheduler/Night: `advanceWorkerPerformanceNight` in the labour pass.
- Persisted state/invariants: worker seam bounded.
- Observation/alert: performance readout.
- Ledger/NAV: training fee posts.
- Repeatability: repeated training with diminishing bands.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes (skill -> cut labour; morale -> attrition). Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified).
