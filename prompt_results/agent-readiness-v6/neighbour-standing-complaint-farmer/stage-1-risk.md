# Stage 1 - Risk

Verdict: **Fully functional**.

Goal: `driftComplaintRisk` derives complaint likelihood from wind, buffer and neighbour state, not a caller flag.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `driftComplaintRisk` (`src/farmbench/engine/community.ts:981`) - sensitivity, proximity `1/(1+d²)`, wind factor, downwind bearing alignment, buffer mitigation; capped at 0.9 | source-visible arithmetic |
| Exposure filter | `neighbourWithinDriftDistance` (`community.ts:875`), used at `:897` inside `neighbourIsDriftExposed` | source-verified |
| Tolerance | `SPRAY_DRIFT_RISK_TOLERANCE` 0.25 (`community.ts:1033`); `sprayDriftDecision` maps risk to `PROCEED`/`HOLD` (`:1045` area) | source-verified |
| Consumers | spray booking annotation `src/farmbench/tools/registry/field-work.ts:393`; drift settlement `src/farmbench/engine/crop-interventions.ts:397` (via `applySprayDriftComplaints`); observation `src/farmbench/engine/observe-views.ts:3711`; `get_drift_risk` tool (`src/farmbench/tools/registry/community.ts:1904`) reads it at `:1935` | source-verified |
| RNG | complaint roll is seeded on the `weather` stream (per `lat.md/crop-operations.md#Interventions`), not caller-supplied | source-verified (doc + draw site) |
| Water setback | `waterSetbackGate` (`community.ts:916`), read by the community tool at `:1961` | source-verified |

## Gate results

- Exposed: pass - risk is readable (`get_drift_risk`) and applied at the spray settlement site.
- Reachable: pass - neighbours and a sprayed field are opening-state facts.
- Executed: pass - risk is recomputed from state + weather at both read and settle time.
- Effective: pass - a caller cannot set the risk; only wind/buffer/neighbour geometry moves it.
- Observable: pass - risk, tolerance and hold/proceed are published.
- Settled/durable: pass - the resulting complaint is persisted (stage 2).
- Repeatable: pass - deterministic per seed/day.

No findings at this stage.
