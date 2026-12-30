# Stage 8 — Interaction with fields, herds, machines and staff

Evidence class for this stage: **source-verified** only.

## Verdict

**Partially functional.** The booking is field-scoped, the stand effect touches only the booked field, rotation memory and seed inventory are respected, and `plant` is distinct from `drill`/`till`/`tiling`/`combine_harvest`. However, hired crew-days do **not** substitute for an unavailable owned planter or operator (F-01), and the zoned booking alias is dropped (F-02).

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Booking consumes a real `fieldId` | `UNKNOWN_FIELD` (`hire-contractor.ts:312-315`); booking `supplierId` is the field id; invariant requires the field to exist (`invariants-extra.ts:835-846`) | source-verified |
| Phase gate M/A/E | `hire_contractor.phase = 'M/A/E'`; `plant_field.phase = '*'` (allowed, since planting work is scheduled) | source-verified |
| Stand effect only on that field | `applyPlantCompletion` receives the order's `fieldId` and rewrites only that field; `contractorBookingFieldEffect` keys on `item.supplierId` and returns `state` for plant/drill (no extra stand) | source-verified |
| Hired crew substitutes for owned planter | **No.** `plant_field` → `bindRunnableCropWorkOrder` only uses `state.machinery.machines` and owner/hired operators; `activateOperationWorkOrder` returns `UNKNOWN_ID` for `'CONTRACTOR'`. No booking→machine mapping exists (`registry-work-order-zones.ts:284-400`; `registry-work-order-activation.ts:238-244`). | source-verified (F-01, Critical) |
| Hired crew substitutes for operator | **No.** `activateOperationWorkOrder` requires `operatorId === 'W-owner'` or an employed worker (`:331-343`); the booking does not create or bind one. | source-verified (F-01) |
| No double-counting of labour | when a farm *does* own a planter, the contractor booking does not consume owned machine wear/fuel (contractor immediate path sets `machineId: null`) — but the plant work order still charges the owned operator's hours and wear, so the same planting can be paid for twice (contractor fee **and** owned machine wear on the bound planter). | source-verified |
| Rotation memory respected | `plantingRotationQuality`, `rotationPolicy: 'strict'` → `ROTATION_REJECTED`; `fieldHistory` reads; `TENDER_CLEANOUT_REQUIRED` guard on crop switch (`registry-work-order-planting.ts:1214-1231`, `1530-1575`) | source-verified |
| Seeds respected | seed lots resolved from `state.inventory`; `requireSeedInventoryForPlantOrder`; non-licensed trait lot → `LICENSE_REQUIRED`; untested saved seed warns; refuge policy gate (`:1161-1211`, `1675-1710`) | source-verified |
| Distinct from `drill` | separate ids, base 3200 vs 2800, pool 30 vs 20; `CONTRACTOR_SERVICE_FOR_OPERATION` maps `plant`→`plant` only | source-verified |
| Distinct from `till`/`tiling`/`combine_harvest` | separate services and separate field-effect branches (`hire-contractor.ts:1411-1428` op map; `coop-system.ts:1052-1130`) | source-verified |
| Herds untouched | `plant` code never mutates `state.livestock`; no grazing interaction except the pasture-occupancy gate (`FIELD_OCCUPIED` → `manage_pasture`, `registry-work-order-planting.ts:715-724`) | source-verified |

## Trace

- Field: booked via `hire_contractor` (`supplierId`), consumed on `plant_field` (`contractorBookingForPlanting`), completed into `fields[].cropStand` (`applyPlantCompletion`).
- Machine/operator: `registry-work-order-activation.ts` / `registry-work-order-zones.ts` — owner fleet and labour only.
- Seed: `input-market.ts` `requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder`; persisted drawdown plus `inputMarketSeedConsumption.workOrderIds` idempotency.
- Rotation: `plantingRotationQuality` + strict rotation policy.

## Consequence

The service is distinct and field-safe, but the "do not own a planter" premise fails: the contractor is never bound as the working machine, so the planted acres are transformed by the owned equipment, not by the hired crew.
