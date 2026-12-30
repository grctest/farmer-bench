# Stage 8 — Interaction with fields, herds, machines and staff

## Verdict

**Partially functional** (source-verified). The booking is field-scoped and the
enabling plant touches only that field, honouring rotation and seed inventory.
Hired drill crew-days still do **not** substitute for an owned plant-capable
machine/operator (F-01) and drill shares the plant agronomy (F-13).

## Scope

Verify the booking consumes a real `fieldId` and phase M/A/E; `plant_field`
changes only that field's stand; hired crew-days substitute for an unavailable
owned drill/operator without double-counting labour; rotation memory and seed
inventory are respected; the service stays distinct from `plant`, `till`,
`tiling` and `combine_harvest`.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Field scope | `hire-contractor.ts` lines 305–345, 405–545 | `fieldId` must exist, not be an energy site, not carry `enterpriseUse`; booking persisted with `supplierId: fieldId` | source-verified |
| Field-only effect | `field-work.ts` `plant_field` → `createPlantingWorkOrder` | Creates a plant work order for the single `fieldId`; completion writes only that field's `cropStand` | source-verified |
| Phase M/A/E | `hire_contractor` / `cancel_contractor_booking` phase declarations + dispatcher | Booking only in Morning/Afternoon/Evening | source-verified |
| Rotation memory | `createPlantingWorkOrder` (`plantingRotationQuality(field, cropId, yearIndex)`) | Multiplies `seedQuality`; warnings from `field.fieldHistory` | source-verified |
| Seed inventory | `requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder` | Seed must be on hand and is consumed once | source-verified |
| Machine binding | `maybeActivateCropWorkOrder(..., {requireRunnable:true})` → `bindRunnableCropWorkOrder` | Requires an owned machine from `state.machinery.machines`; booking is not substituted (F-01) | source-verified |
| Labour double-count | The contractor order path builds `machineId: null/operatorId: null` or a synthetic `CONTRACTOR` order (harvest/spray); `plant_field` runs the farm's own operator hours | No farm-operator hours are charged for the contractor booking itself, but the enabling plant uses an owned operator/machine | source-verified |
| Distinct services | `CONTRACTOR_SERVICE_IDS`, `BASE_RATE_CENTS`, `BASE_POOL_CREW_DAYS`, `CONTRACTOR_SERVICE_FOR_OPERATION` | `drill` separate from `plant`, `till`, `tiling`, `combine_harvest`; `till`/`tiling` only take their own branches; `drill` shares the `plant` operation | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Booking requires a real field and M/A/E | source-verified | handler + dispatcher |
| `plant_field` changes only the booked field's stand | source-verified | work-order completion |
| Seed inventory and rotation respected | source-verified | `input-market.ts`, `createPlantingWorkOrder` |
| Crew-days substitute for owned machine/operator | **no** | F-01 |
| No labour double-count | source-verified | contractor path constructs no paid farm operator hours |
| Service distinct from plant/till/tiling/combine_harvest | source-verified (rate/pool/id) | `contractor-capacity.ts` |
| Drill agronomy distinct from plant | **no** | F-13 |

## Findings

- **F-01 (High):** the enabling plant still requires an owned machine.
- **F-13 (Low):** drill uses the row planter and the same seeding logic.

## Notes

- The same field-level check for `enterpriseUse` is shared by `plant` and
  `drill`; an energy/enterprise field refuses both with
  `terminate_land_enterprise`.

