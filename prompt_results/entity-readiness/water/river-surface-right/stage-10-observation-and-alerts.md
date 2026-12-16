# Stage 10 — Observation and alerts (river surface right)

Verdict: **Partially functional** [source-verified].

- `get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`, observation and winterisation/burst alerts disclose limit, used, capacity, stage and next tool.
- **Gap WATER-D (Medium)**: right expiry/acres are not published before they bite (prompt WRA-01); under drought, the source availability cut is not shown against the held right either (WATER-C).
- Trace: `water-rights.ts#fieldWaterBudgetView`, `#irrigationWindowAdvice`.
