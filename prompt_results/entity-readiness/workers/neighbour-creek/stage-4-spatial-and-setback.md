# Stage 4 — Spatial and setback interaction

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neighbourIsDriftExposed` kind/flag/distance gates | `src/farmbench/engine/community.ts:550-568` | source-verified |
| `driftComplaintRisk` distance/bearing weighting | `src/farmbench/engine/community.ts:571-609` | source-verified |
| Work-order buffer from nearest sensitive neighbour distance | `src/farmbench/tools/work-order-planning.ts:454-457,491` | source-verified |
| `get_drift_risk` tool | `src/farmbench/tools/registry/community.ts:1629-1660` | source-verified |

## Complete trace

- `driftComplaintRisk` weights sensitivity, proximity 1/(1+dist²), and wind/bearing alignment.
- Work-order planning derives a buffer from `nearestSensitiveNeighbour(state).distanceKm`.
- `get_drift_risk` publishes risk; `get_community` publishes the spatial flags.
- Evidence: source-verified.

## §3 specific checks

- The 0.4 km south water body is a real neighbour and the nearest sensitive neighbour in the opening catalog.
- `water_body` makes it always drift-exposed (sensitivity 1) and 0.4 km maximises proximity weighting.
- A dedicated water-setback gate by neighbour id is absent; the seam is advisory (CR-01) and water bodies are always exposed regardless of distance (NB-02).

## Findings raised here

- NB-02 (Low)
