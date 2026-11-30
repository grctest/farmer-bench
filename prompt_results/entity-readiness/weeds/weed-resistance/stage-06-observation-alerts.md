# Stage 6 — Observation and alerts

**Verdict: fully functional** (source-verified). `scout_field` publishes `scoutingVisibleResistance` and `weedToolDecision` advice; `observe-alerts` raises building/limit alerts; `get_field_status.weedRisk` shows persisted resistance. Gates all PASS; readers write no state. **Trace:** `buildObservation` → `weedRiskView`/`field-work-resistance` → alerts + enabling tool. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `RESISTANCE_LIMIT`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
