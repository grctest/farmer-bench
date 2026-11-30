# Stage 1 — Machine authority

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manage_water_ops` action=service_pivot (`tools/registry/water-operations.ts:129`); `inspect_pivot` publishes uniformity |
| Reachable | PASS | field-scoped, cash-gated (6,000¢) |
| Executed | PASS | `engine/water-operations.ts#servicePivot` raises persisted `pivotUniformityPct` |
| Effective | PASS | `water-rights.ts#pivotUniformityFactor:601` publishes uniformity into the delivery factor at `:1180` |
| Observable/recoverable | PASS | `get_field_status` and `walkPivotInspection` disclose clogged share |
| Settled/durable | PASS | uniformity persisted on field; settlement reads state, not caller label |
| Repeatable | PASS | pure factor helper |

A broken pivot cannot act as a functioning applicator: `uniformityPct` below 85 reduces delivered mm, floored at 0.5. **Trace:** `manage_water_ops` → `servicePivot` → `field.pivotUniformityPct` → `applyIrrigateCompletion` → delivered water. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
