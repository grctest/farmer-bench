# Stage 2: Establishment

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: plant an eligible forage crop through `order_input`/`plant_field`; verify the actual `FORAGE_CROPS` set, seed units, work-order activation and stand establishment.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `order_input` / `plant_field` | field-work and inputs domains | source-verified | pass |
| Effective | supported forage ids | `FORAGE_CROPS` (`forage.ts:80`), `isForageCropId` (`forage.ts:106-110`) | source-verified | pass |
| Executed | forage work order | `createOperationWorkOrder` (`registry-work-orders.ts`) used `registry-work-order-forage.ts:215` | source-verified | pass |
| Effective | stand eligibility | `forageCutBlockReason` (`forage.ts:415`) via `forageSourceMatches` (`437`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `plant_field` and `order_input` are registered in their domains; forage crops come from the crop catalog.
- **Registration/availability:** normal field-work phase gates.
- **Handler:** planting establishes a stand on the field; `manage_forage` only accepts a crop id in `FORAGE_CROPS` (`registry-work-order-forage.ts:59-61`).
- **Engine mutation:** stand state on the field (`cropStand`), later read by the cut gate (`forage.ts:426-448`).
- **Scheduler/Night caller:** planting completes through the scheduler.
- **Persisted state/invariants:** stand persisted per field.
- **Observation/alert:** `get_crop_guide` (`observability.ts:1633`) exposes eligible crops; `manage_forage status` lists forage crops (`349-358`).
- **Ledger/NAV:** seed cost posts through the standard input path.
- **Source symbol:** `FORAGE_CROPS` (`forage.ts:80`).
- **Evidence class:** source-verified.

## Result

Only ids in the real `FORAGE_CROPS` set are accepted, and cut eligibility checks the actual stand. No defect in the traced scope. Not re-probed at runtime.
