# Stage 6 — Observation and alerts

**Verdict: fully functional** (source-verified). `scout_field` publishes `scoutingVisibleResistance` and `weedToolDecision` advice; `observe-alerts` raises building/limit alerts; `get_field_status.weedRisk` shows persisted resistance. Gates all PASS; readers write no state. **Trace:** `buildObservation` → `weedRiskView`/`field-work-resistance` → alerts + enabling tool. **Evidence class:** `source-verified`.
