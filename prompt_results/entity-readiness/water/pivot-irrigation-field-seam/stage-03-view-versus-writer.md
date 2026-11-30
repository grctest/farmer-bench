# Stage 3 — View versus writer

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `fieldWaterBudgetView` published as `fieldWaterBudget` on `get_field_status` (`observability.ts:566`) |
| Reachable | PASS | read-only status tool |
| Executed | PASS | view computes rights/used/remaining/capacity/window/winterisation from state |
| Effective | PASS | view writes nothing; `applyIrrigateCompletion` is the sole field-water writer |
| Observable/recoverable | PASS | limit, used, last event and next tool disclosed |
| Settled/durable | PASS | no settlement from the reader |
| Repeatable | PASS | pure |

The prompt's 'no live caller' premise is stale (SF-03); the view is a live advisory reader. **Trace:** `get_field_status` → `fieldWaterBudgetView(state, field)` → read-only rows. **Evidence class:** `source-verified`; premise `historical`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
