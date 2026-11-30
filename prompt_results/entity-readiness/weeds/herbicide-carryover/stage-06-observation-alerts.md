# Stage 6 — Observation and alerts

**Verdict: fully functional** (source-verified). `get_field_status.weedRisk` publishes persisted carryover; `HERBICIDE_CARRYOVER_HIGH` alert carries `enablingTool: get_crop_guide`; `scout_field` publishes the decision ladder. Gates all PASS; readers write no state. **Trace:** `buildObservation` → `weedRiskView` → alerts → enabling tool. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`, `PLANT_BACK_RESIDUE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
