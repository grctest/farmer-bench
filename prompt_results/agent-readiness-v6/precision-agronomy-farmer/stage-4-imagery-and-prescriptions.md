# Stage 4 — Imagery and prescriptions

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `order_imagery`, `get_imagery_status`, `apply_imagery_prescription` (`imagery.ts`), `set_variable_irrigation`/`schedule_irrigation`/`schedule_fertigation` (`crop-animal-expansion.ts`), `variable_rate_apply` (`observability-variable-rate.ts`) — one entry each (source-verified) |
| Reachable | Pass | Catalog imagery products, cash, real field and zones (source-verified) |
| Executed | Pass | `applyImageryPrescription` rejects stale orders and writes per-zone VRI (source-verified); `variable_rate_apply` persists prescriptions and audit logs idempotently (source-verified) |
| Effective | Pass | `createFertilizerWorkOrder` reads `field.prescriptions` via `prescriptionRatePerAcre` with `rateSource:'prescription'` (`registry-work-orders.ts:960-986`) (source-verified) |
| Observable/recoverable | Pass | `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode:'precision_grid'` (`imagery.ts:287`) (source-verified) |
| Settled/durable | Pass | Zone application logs keyed deterministically by (field, zone, product, day) (source-verified) |
| Repeatable/economical | Pass | Irrigation/fertigation work orders still require activation; `QUEUED` returns `enablingTool:'activate_work_order'` (source-verified) |

## Trace

`orderImagery` (`engine/imagery.ts:140`) seeds noisy per-field readings; `applyImageryPrescription` (`:253`) rejects an order from another year or expired freshness with `PRECONDITION_FAILED` + `enablingTool:'order_imagery'`, then derives per-zone multipliers. `setVariableIrrigation` (`engine/variable-irrigation.ts:138`) bounds factors to `[0.5,1.5]` and requires `irrigationZoneIds`; `settleVariableIrrigation` (`:99`) is called by the live irrigation path. `variable_rate_apply` (`observability-variable-rate.ts:18`) mirrors realism zones into managementZones, persists prescriptions with `unit:'lb/ac'` and dedupes audit lines. `fertilise_field` (via `createFertilizerWorkOrder`) consumes those prescriptions when no manual rate is supplied. No runtime probe was run.
