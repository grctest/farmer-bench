# Stage 3 — Acceptance

Evaluate `rotationAcceptance` and `yearsSinceHistoryCrop` and prove which live
planting path consumes them.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Enforced inside `createPlantingWorkOrder` (registry-work-order-planting.ts:1420), not a standalone tool. |
| Reachable | Planting requires the field, crop, tillage prerequisites; `rotationPolicy` is an optional argument. |
| Executed | `rotationAcceptance` (field-history.ts:138) computes `yearsSince`, `consecutiveYears`, reasons and a `penaltyFactor`. Under `policy: 'strict'` and non-empty reasons it returns `accepted: false`; the planting handler returns `ROTATION_REJECTED` (registry-work-order-planting.ts:1419-1441). |
| Effective | Default policy is `advisory` (`strictPolicyFromInput`, registry-work-orders.ts:127-143): a tight rotation plants with only downstream quality penalties. |
| Observable/recoverable | Rejection carries `yearsSince`, `requiredIntervalYears`, `consecutiveYears`, `reasons`, `enablingTool: plant_field`, `advice`. |
| Settled/durable | No state change on rejection. |
| Repeatable/economical | Strict mode is per-call, not persisted. |

## Per-stage trace

- **Tool/schema:** `create_planting_work_order {..., rotationPolicy?: 'strict'|'advisory'}`
  (aliases `rotation_policy`, `strict`).
- **Handler:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`.
- **Engine mutation:** none when rejected; otherwise the work order.
- **Scheduler/Night caller:** scheduler executes the planting order.
- **Persisted state/invariants:** field history read only.
- **Observation/alert:** rejection payload; planting warnings collected at line 1399.
- **Ledger/NAV:** none in this stage.
- **Source symbol:** `src/farmbench/engine/field-history.ts#rotationAcceptance`,
  `#yearsSinceHistoryCrop`, `#withFieldHistory`.
- **Evidence class:** source-verified.

## Notes

The prompt's open lead R-01 ("`rotationAcceptance` never refuses a planting") is
only true by default. With `rotationPolicy: 'strict'` it does refuse. Impossibility
is not caller-forgeable: history comes from `field.fieldHistory`.

`crop-zones.ts:1248` also calls `rotationAcceptance` (via
`rotationPenaltyForZone`), but that helper has no caller, so it is advisory-only.
