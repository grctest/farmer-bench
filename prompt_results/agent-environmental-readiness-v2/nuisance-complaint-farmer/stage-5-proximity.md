# Stage 5 — Proximity

Are complaints spatially and causally plausible? `nearestSensitiveNeighbour`, `wildlifeAlerts`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | drift risk + wildlife alerts in observation |
| Reachable | Yes | field geometry and wildlife seams |
| Executed | Yes | on spray and Night |
| Effective | Yes | proximity and sensitivity weight risk |
| Observable | Yes | `get_drift_risk`, wildlife alerts |
| Settled | Yes | routes to a named neighbour |
| Repeatable | Yes | deterministic hash geometry |

## Trace

- `driftComplaintRisk` (`src/farmbench/engine/community.ts:743`) weights neighbour sensitivity (water body 1, sensitive crop/beekeeper 0.9, town 0.5, else 0.7), proximity `1/(1+d²)` and downwind alignment.
- `nearestSensitiveNeighbour` (`:899`) picks the most exposed neighbour; used by spray complaint routing (`src/farmbench/engine/crop-interventions.ts:395`) and label checks.
- `wildlifeAlerts` (`src/farmbench/engine/wildlife.ts:808`) emits pressure/combustion-aligned alerts with an enabling tool and a crop-damage complaint id.
- Observation: `observe-views.ts:3397` spreads wildlife alerts; `:2325` publishes drift risk.
- Source symbols: `src/farmbench/engine/community.ts:743`, `:899`; `src/farmbench/engine/wildlife.ts:808`.
- Evidence class: source-verified.

## Notes

Proximity is causal for drift (distance, bearing, sensitivity, wind) and plausible for wildlife (field pressure). For odour/noise/trespass events the target is just the first neighbour, so causality there is name-level only (Low); runoff events, unlike those, do route to the nearest sensitive neighbour (`community.ts:1399-1402`). Causal night signals already use the kind-specific `complaintTargetForKind` (`community.ts:960-983`).
