# Stage 4 — Irrigation and fertility — high-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `schedule_irrigation`, `schedule_fertigation` | `tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder`, `#maybeActivateCropWorkOrder` | work orders live | source-verified |
| Executed | scheduler | `engine/scheduler/index.ts#runScheduler` | binds completion to `recordCompletedWorkOrder` | source-verified |
| Effective | crop completion | `engine/crop-completion.ts#applyCropWorkOrderCompletion` | paid water/fert change stand quality/yield factors | source-verified |
| Reachable | gates | label/REI and weather windows | generic application gates, not flower-specific | source-verified |

## Trace

- **Exposed / reachable:** irrigation/fertigation work orders bind qualified resources and queue with activation.
- **Executed / effective:** paid inputs change live quality/yield, not just a log.
- **Observable:** generic alerts; no runtime replay.
- **Settled:** settlement faults recorded as `CROP_SETTLEMENT_FAILED` (v6 wiring).

## Gaps

- AUD-02 (Medium): heat/fert interaction with flowering quality uses generic weights for flowers.

## Verdict rationale

Paid irrigation/fertigation is consequential; partial only for the flower heat-rule gap and unprobed runtime.
