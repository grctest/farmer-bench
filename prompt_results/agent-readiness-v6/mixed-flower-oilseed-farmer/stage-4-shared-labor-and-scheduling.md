# Stage 4 — Shared labor and scheduling — mixed flower + oilseed farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | work orders | `tools/registry-work-orders.ts`, `engine/scheduler/index.ts#runScheduler` | shared capacity/queueing | source-verified |
| Reachable | labor | `engine/labor-system.ts#createLaborSystem`, `#dailyLaborCycle` | shared crew capacity | source-verified |
| Executed | completion | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyFlowerHarvestCompletion` | crop-specific branches route by crop id | source-verified |
| Effective | worker skill | `engine/workforce.ts#performanceScore`, `workerSkillFactor` | affects flower lot value (no per-cut charge, see seasonal folder) | source-verified |

## Trace

- **Exposed / reachable:** both enterprises draw from one labor pool with queueing.
- **Executed / effective:** a flower cut routes to `applyFlowerHarvestCompletion` by crop id, not to a grain harvest; the branches are distinct.
- **Observable:** generic scheduler alerts; no runtime replay.
- **Settled / repeatable:** no per-cut labour charge (shared with MI-04/SL-04).

## Gaps

- Cross-binding guarded by crop id in source; no runtime probe to confirm at dispatcher level.

## Verdict rationale

Shared labor and correct work-order routing are present; "partially" reflects the unprobed runtime and absent per-cut charge.
