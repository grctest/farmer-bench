# Stage 6 — Observation and alerts

**Verdict: fully functional** (source-verified). `get_field_status.weedRisk` publishes persisted carryover; `HERBICIDE_CARRYOVER_HIGH` alert carries `enablingTool: get_crop_guide`; `scout_field` publishes the decision ladder. Gates all PASS; readers write no state. **Trace:** `buildObservation` → `weedRiskView` → alerts → enabling tool. **Evidence class:** `source-verified`.
