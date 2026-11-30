# Stage 1 — Identity and state

**Verdict: fully functional** (source-verified). Resistance is engine-derived state exposed through `scout_field` (`field-work.ts` publishes `scoutingVisibleResistance`) and `get_field_status.weedRisk` (`observability.ts:567`); profile/state shape bounded and validated at `state/invariants.ts`. All seven gates PASS: state-derived numbers, not caller labels. **Trace:** `observability.ts#weedRiskView` → persisted same-mode resistance. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `RESISTANCE_LIMIT`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
