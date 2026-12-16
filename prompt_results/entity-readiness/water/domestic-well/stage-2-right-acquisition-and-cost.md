# Stage 2 — Right acquisition and cost (domestic well)

Verdict: **Partially functional** [source-verified].

- `buy_water_right` prices `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` from the catalog source and field acres; `acquireWaterRight` writes `WELL-<fieldId>` with `expiresYearIndex = year + max(1, years)`, `priorityYear`, pump efficiency 0.65 and condition 100; cash and the well seam are written once.
- Caller limit/term overrides are refused or echoed; the price is handler-derived.
- **Gap WATER-B (Medium)**: `acquireWaterRight` replaces an existing right with the same id and sets `usedMl: 0`, so re-buying resets annual usage (prompt WRA-02).
- **Gap WATER-A (High)**: `ensureFieldWater` creates a free default right/well (25 ML, 3,000 LPM) on any irrigable parcel, so the purchase is optional (see stage 4).
- Trace: `water-rights.ts#acquireWaterRight` (236-288), `tools/registry/water.ts`.
