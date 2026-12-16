# Stage 8 — Setbacks and environmental gates (domestic well)

Verdict: **Fully functional** [source-verified].

- `fieldWaterSetbackCheck` uses well <30 m & >15 mm, water <10 m & >20 mm, house <15 m & >25 mm, efficacy 0.7 on breach; `fieldSetbackDistancesFromFeatures` produces bounded distances (`MAX_FIELD_SETBACK_M = 1_000`) from parcel features and `waterSetbackGate` is called at `tools/registry/community.ts:1960` (prompt WF-02 resolved).
- `fieldWaterBudgetView` is an advisory reader exposed on `get_field_status`; it never gates an action, which is consistent with its documentation (not a defect).
- Trace: `water-rights.ts:1379-1455`, `community.ts#waterSetbackGate`.
