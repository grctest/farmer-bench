# Stage 10 — Observation and alerts (water right)

Verdict: **Partially functional** [source-verified].

- `get_water_status`, window advice, budget view and winterisation/burst alerts disclose limit, remaining volume, stage and next tool.
- **Gap WATER-D (Medium)**: right expiry and acres are not observable before they bite (prompt WRA-01).
- Trace: `water-rights.ts#fieldWaterBudgetView`, `#irrigationWindowAdvice`.
