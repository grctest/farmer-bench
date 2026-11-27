# Stage 4 — Spatial and setback interaction

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neighbourIsDriftExposed` kind/flag/distance gates | `src/farmbench/engine/community.ts:550-568` | source-verified |
| `driftComplaintRisk` distance/bearing weighting | `src/farmbench/engine/community.ts:571-609` | source-verified |
| Work-order buffer from nearest sensitive neighbour distance | `src/farmbench/tools/work-order-planning.ts:454-457,491` | source-verified |
| `get_drift_risk` tool | `src/farmbench/tools/registry/community.ts:1629-1660` | source-verified |
| `neighboursForCrop` has no live caller | `src/farmbench/engine/community.ts:230-237` | source-verified |

## Complete trace

- `driftComplaintRisk` weights sensitivity, proximity 1/(1+dist²), and wind/bearing alignment.
- Work-order planning derives a buffer from `nearestSensitiveNeighbour(state).distanceKm`.
- `get_drift_risk` publishes risk; `get_community` publishes the spatial flags.
- Evidence: source-verified.

## §3 specific checks

- The 45-acre pumpkin neighbour is drift-exposed through `sensitive_crop` and its 1.2 km east placement weights proximity/bearing (`community.ts:597-606`).
- Sensitive-crop neighbours are always exposed regardless of distance (NB-02); crop-specific resolution is an orphan helper (OR-01).

## Findings raised here

- NB-02 (Low)
