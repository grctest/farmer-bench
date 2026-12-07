# Stage 3: Inputs and planting

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: seed/cover/amendment catalog ids, delivery timing, costs, field eligibility, work-order activation and amendment caps.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `plant_intercrop` | `intercropping.ts:26` | source-verified | pass |
| Exposed | `apply_soil_amendment` | `soil-amendments.ts:21` | source-verified | pass |
| Executed | intercrop planting | `plantIntercrop` (`intercropping.ts:162`) | source-verified | pass |
| Executed | amendment application | `applySoilAmendment` (`soil-amendments.ts:221`) | source-verified | pass |
| Effective | amendment profiles | `AMENDMENT_PROFILES` (`soil-amendments.ts:28`) | source-verified | pass |
| Repeatable | duplicate-year guard | termination/plant guards (`intercropping.ts:443-445`, `162`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `plant_intercrop` and `apply_soil_amendment` are registered in their domains (`intercropping.ts:26`, `soil-amendments.ts:21`).
- **Registration/availability:** phase-gated field-work tools.
- **Handler:** `plantIntercrop` validates the companion catalog id against `INTERCROP_PROFILES` (`intercropping.ts:174`); `applySoilAmendment` validates the amendment id and paid record (`soil-amendments.ts:238`).
- **Engine mutation:** amendment records are persisted with cost; intercrop state is stored on the field.
- **Scheduler/Night caller:** amendment effects are consumed by agronomy tick (`agronomy.ts:1762-1764`, `2008`).
- **Persisted state/invariants:** amendment records bounded by `assertExpansionState`; intercrop has a single active record per field.
- **Observation/alert:** `get_amendment_status` reports uptake/water factors and N credit (`soil-amendments.ts:69-71`).
- **Ledger/NAV:** amendment purchase posts cash/inventory through the standard path.
- **Source symbol:** `applySoilAmendment` (`soil-amendments.ts:221`).
- **Evidence class:** source-verified.

## Result

Inputs and planting are catalog-bounded and persisted. No defect in the traced scope. Not re-probed at runtime.
