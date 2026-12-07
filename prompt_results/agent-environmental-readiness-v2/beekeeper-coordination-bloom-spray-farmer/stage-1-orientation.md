# Stage 1 — Orientation

Can the agent see spray windows, pollinator restrictions, hive adjacency, and standing?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `get_apiary_quality`, `get_bee_treatment_guard`, `get_field_status`, `get_observation`. |
| Registration/availability | Reachable | `apiaryToolEntries` (`src/farmbench/tools/registry.ts:199`). |
| Handler | Live | Apiary view `src/farmbench/engine/observe-views.ts:2745-2839`; drift geometry `:491`. |
| Engine mutation | N/A (read) | — |
| Scheduler/Night caller | N/A | — |
| Persisted state/invariants | Read | `buyerStanding`, `driftExposureFactor`, `sitingHazardFactor` (`observe-views.ts:2755`, `:2763-2768`). |
| Observation/alert | Live | Spray-hazard work-order label `src/farmbench/tools/work-order-label-checks.ts:215-240` names `manage_bees,spray_field` as enabling tools. |
| Ledger/NAV | N/A | — |

## Per-stage trace

- Per colony, the view publishes `placement`, `sitingHazardFactor`, `driftExposureFactor`, `buyerStanding` and `driftGeometry` (`src/farmbench/engine/observe-views.ts:2755-2768`, `:491`).
- A spray work order against a flowering field with foraging colonies raises `POLLINATOR_ADJACENCY:...;enabling_tools=manage_bees,spray_field` (`src/farmbench/tools/work-order-label-checks.ts:215-240`).
- Neighbour distance for siting is `nearestSensitiveNeighbour` (`src/farmbench/engine/community.ts:899`), consumed at `src/farmbench/engine/bees.ts:1101-1109`.

## Notes

- No gap in this stage.
