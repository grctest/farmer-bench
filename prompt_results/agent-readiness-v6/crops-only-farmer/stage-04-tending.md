# Stage 4: Tending

Scouting, pest/disease pressure, label/REI gates, weather windows, water operations, tillage, termination, cover crops and amendments.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `scout_field`, `soil_test`, `manage_water_ops`, `set_tillage_system`, `terminate_crop`. |
| Reachable | Partial | Cash/owner-time costs; soil test 1-3 business-day latency; not re-traced. |
| Executed | Partial | Direct scouting/sampling actions (not scheduler orders) per prompt; work-order ops for spray/fertilize/irrigate. |
| Effective | Partial | Spray legality derives persisted stamps (`work-order-planning.ts#sprayLegalContextWithBuffer`) with caller values only as overrides. |
| Observable | Verified (doc) | Blocking-label taxonomy; `recordFertilizerSpill` records metered events. |
| Settled | Partial | Input and fuel costs; not re-probed. |
| Repeatable | Verified | REI/PHI/plant-back windows. |

## Trace

- Public tool/action: as listed.
- Registration/availability: field-work group and direct action tools.
- Handler: `fieldWorkToolEntries`; planning helpers in `src/farmbench/tools/work-order-planning.ts`.
- Engine mutation: field stamps, crop state, soil amendments.
- Scheduler/Night caller: spray/irrigation orders via scheduler.
- Persisted state/invariants: field stamps (plant-back, REI), soil tests.
- Observation/alert: label conflicts, weather window holds.
- Ledger/NAV: input/fuel/labour.
- Source symbol: `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`.
- Evidence class: committed-artifact + source-verified.

## Verdict

Partially functional. The label-gate design is state-derived; the full tending loop was not executed.
