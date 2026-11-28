# Stage 3 — Scheduling cuts — flower seasonal-labor farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `set_worker_schedule`, `setStandingDuty`, `delegate_work_order` | `engine/workforce.ts#setStandingDuty`, `tools/registry/workforce.ts#workforceToolEntries` | generic scheduling/duties live | source-verified |
| Effective | skill / hours | `engine/workforce.ts#workerSkillFactor`, `#reserveHoursForState`, `bindRunnableCropWorkOrder` | qualified binding and hour reservation | source-verified |
| Executed | cut work order | `engine/scheduler/index.ts#runScheduler`, `engine/crop-completion.ts#applyCropWorkOrderCompletion` | generic work orders; no flower cutting task (SL-04) | source-verified |

## Trace

- **Exposed / reachable:** workers can be scheduled and standing duties set.
- **Executed / effective:** a qualified worker can bind to a crop work order; skill affects lot value.
- **Observable:** no flower-cut duty or delivery-window binding (SL-05).
- **Settled / repeatable:** no runtime replay.

## Gaps

- SL-04 (High): no flower cutting task; SL-05 (Medium): no florist delivery duty.

## Verdict rationale

Generic scheduling is live; flower-cut-specific task binding is not.
