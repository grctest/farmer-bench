# Stage 1 — Identity and acquisition (water right)

Verdict: **Partially functional** [source-verified].

- A right is dated state with id `WR-<fieldId>` (surface) or `WELL-<fieldId>` (well); `acquireWaterRight` sets `expiresYearIndex = year + max(1, years)`.
- `get_water_status` exposes limit, acres, expiry and remaining volume from persisted state.
- **Gap WATER-A (High)**: `ensureFieldWater` lazily creates a default right/well (25 ML, 3,000 LPM) for an irrigable parcel, so acquisition is bypassed.
- Trace: `water-rights.ts#acquireWaterRight`, `#ensureFieldWater`.
