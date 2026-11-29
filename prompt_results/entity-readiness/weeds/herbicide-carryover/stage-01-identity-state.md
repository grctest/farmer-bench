# Stage 1 — Identity and state

**Verdict: fully functional** (source-verified). `herbicideCarryover` is a bounded 0..1 soil residue on `FieldState`, published in `get_field_status.weedRisk`. Gates Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable all PASS: engine-derived (not caller label), validated at state boundaries, persisted across ticks. **Trace:** `observability.ts#weedRiskView` → `field.herbicideCarryover` → `HERBICIDE_CARRYOVER_HIGH` alert. **Evidence class:** `source-verified`.
