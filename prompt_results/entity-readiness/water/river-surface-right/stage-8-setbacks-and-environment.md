# Stage 8 — Setbacks and environmental gates (river surface right)

Verdict: **Fully functional** [source-verified].

- `fieldWaterSetbackCheck` (well 30 m/15 mm, water 10 m/20 mm, house 15 m/25 mm; efficacy 0.7) is consumed at settlement; `fieldSetbackDistancesFromFeatures` with `MAX_FIELD_SETBACK_M` and `waterSetbackGate` at `community.ts:1960` (WF-02 resolved).
- `fieldWaterBudgetView` is advisory by design.
- Trace: `water-rights.ts:1379-1455`.
