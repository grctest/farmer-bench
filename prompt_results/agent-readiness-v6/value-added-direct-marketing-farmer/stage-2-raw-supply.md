# Stage 2 - Raw supply

Goal: prove the actual public path to raw lots (harvest, or `manage_livestock collect` with `unit: kg`), lot identity, grade, units, provenance and withdrawal state - not assume arbitrary raw lots can be bought.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_field`, `manage_livestock collect`, `store_grain`/`manage_storage` | committed-artifact |
| Reachable | pass | needs a mature stand or lactating livestock and capacity | committed-artifact |
| Executed | pass | harvest mints lots; collect with `unit: 'kg'` mints gate-valid raw milk/meat lots | committed-artifact |
| Effective | pass | lot carries grade, moisture, provenance and withdrawal from state; processing probes only the consumed lot's source herd | committed-artifact |
| Observable / recoverable | pass | lot detail, holds, sale-gate countdown | committed-artifact |
| Settled / durable | pass | integer/fractional quantity rules by unit; no duplicate lot ids | committed-artifact |

## Trace

- Tools: `harvest_field`, `manage_livestock collect`, `store_grain`, `manage_storage`.
- Owner symbols: `src/farmbench/engine/harvest.ts#harvestToInventory`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- Invariants: non-negative quantities, unit-aware lot records.

## Findings

None.
