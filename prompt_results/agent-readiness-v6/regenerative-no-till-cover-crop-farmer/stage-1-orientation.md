# Stage 1: Orientation

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: read rotation, soil pH/nutrients/water, tillage policy, cover status and input prerequisites before planting.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `get_field_status` | `observability.ts:460` | source-verified | pass |
| Exposed | `get_soil_status` | `observability.ts:2254` | source-verified | pass |
| Exposed | `get_crop_guide` | `observability.ts:1633` | source-verified | pass |
| Exposed | `get_intercrop_status` | `intercropping.ts:135` | source-verified | pass |
| Exposed | `get_field_budget` | `field-work.ts:1883` | source-verified | pass |
| Effective | cover fraction read | `coverFractionForField` (`soil.ts:1369`) used `observability.ts:2512` | source-verified | pass |
| Effective | leaching read | `nitrateLeachingKgHa` (`soil.ts:492`) used `observe-views.ts:2275` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** all five reads are registered once in their domain registries; schemas resolve through `exportToolSchemas` (`registry.ts:844`).
- **Registration/availability:** read-only through `availableToolsForState` (`registry.ts:747`).
- **Handler:** soil/field reads project persisted field soil and stand state.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none required.
- **Persisted state/invariants:** field soil, residue and compaction under `fields[]` (`state/field-state.ts`).
- **Observation/alert:** cover %, leaching and intercrop state are directly readable.
- **Ledger/NAV:** none.
- **Source symbol:** `coverFractionForField` (`soil.ts:1369`).
- **Evidence class:** source-verified.

## Result

All orientation reads are exposed. No defect in the traced scope. Not re-probed at runtime.
