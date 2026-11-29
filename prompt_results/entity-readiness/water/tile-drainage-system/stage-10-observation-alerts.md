# Stage 10 — Observation and alerts

**Verdict: partially functional — two observation gaps (TD-01, TD-03)** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `get_drainage_status`, `get_drainage_risk`, `get_field_status.drainage`, `get_water_status` |
| Reachable | PASS | published in operations/observability tools |
| Executed | PASS | `buildObservation` + `observe-alerts.ts` / `observe-views.ts:2662` |
| Effective | PARTIAL | blowout alert names `repair_tile`; water status publishes per-source availability but a null recommendation has no reason (TD-03 class) |
| Observable/recoverable | FAIL (TD-01/TD-03) | wrong slope in status probability; expired-right completion emits no notice |
| Settled/durable | PASS | notices are persisted in `state.notices` |
| Repeatable | PASS | readers idempotent |

`get_water_status` (`tools/registry/water.ts`) exposes `availabilityFactor`/`capacityLpm` and `recommendedSourceId: recommended?.id ?? null`; the prompt's 'hidden scarcity' friction is partially mitigated but a null recommendation still lacks a reason and enabling tool. **Evidence class:** `source-verified`.
