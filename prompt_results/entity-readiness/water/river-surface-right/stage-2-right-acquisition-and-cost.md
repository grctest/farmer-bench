# Stage 2 — Right acquisition and cost (river surface right)

Verdict: **Partially functional** [source-verified].

- `buy_water_right` prices from limit, flow, years and field acres; `acquireWaterRight` writes `WR-<fieldId>` with expiry `year + max(1, years)` and posts cash once; caller overrides are refused/echoed.
- **Gap WATER-B (Medium)**: re-purchase replaces the right and resets `usedMl` (prompt WRA-02).
- **Gap WATER-A (High)**: a free default well right is created for any irrigable parcel, so the surface purchase is optional (prompt RS-02).
- Trace: `water-rights.ts#acquireWaterRight`.
