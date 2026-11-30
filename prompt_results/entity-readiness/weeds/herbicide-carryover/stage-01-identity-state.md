# Stage 1 — Identity and state

**Verdict: fully functional** (source-verified). `herbicideCarryover` is a bounded 0..1 soil residue on `FieldState`, published in `get_field_status.weedRisk`. Gates Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable all PASS: engine-derived (not caller label), validated at state boundaries, persisted across ticks. **Trace:** `observability.ts#weedRiskView` → `field.herbicideCarryover` → `HERBICIDE_CARRYOVER_HIGH` alert. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`, `PLANT_BACK_RESIDUE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
