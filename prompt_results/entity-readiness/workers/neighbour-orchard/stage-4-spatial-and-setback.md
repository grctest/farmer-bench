# Stage 4 — Spatial and setback interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM = 1.5` only for farms | `src/farmbench/engine/community.ts:541,563-567` | source-verified |
| Sensitive crop yields unconditional exposure | `src/farmbench/engine/community.ts:554-562` | source-verified |
| Distance/bearing scale risk only | `src/farmbench/engine/community.ts:588-607` | source-verified |
| Work-order buffer uses nearest neighbour distance | `src/farmbench/tools/work-order-planning.ts:453-458` | source-verified |
| Live spray complaint caller | `src/farmbench/engine/crop-interventions.ts:284-302` | source-verified |

## Complete trace

- Orchard is `kind: farm` with `sensitive_crop: true`, so `neighbourIsDriftExposed` returns true before the 1.5 km farm distance check (NB-02).
- `get_drift_risk` publishes continuous risk and neighbour geometry; `work-order-planning` derives buffer from nearest sensitive neighbour, not the orchard id by crop (OR-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Distance/bearing used — as weighting/risk only, not a hard setback gate (NB-02).

## Findings raised here

- NB-02 (Low), OR-01 (Low).
