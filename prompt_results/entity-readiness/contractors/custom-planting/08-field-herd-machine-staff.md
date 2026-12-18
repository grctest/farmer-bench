# Stage 8 - Interaction with fields, herds, machines and staff

**Gate:** the booking consumes a real `fieldId` and phase M/A/E; the enabling `plant_field` changes only that field's stand state; hired crew-days substitute for an unavailable owned planter/operator without double-counting labour; a preceding crop's rotation memory and seed inventory are respected; the service stays distinct from `drill`, `till`, `tiling` and `combine_harvest`.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 8.1 | The booking names a real field | `state.fields.find(...)` before booking (`hire-contractor.ts:285-288`); `assertScheduledItems` requires `supplierId` to be a real field (`src/farmbench/engine/state/invariants-extra.ts:753-775`) | source-verified |
| 8.2 | The booking is M/A/E | `hire-contractor.ts:205`; dispatcher clock gate | source-verified |
| 8.3 | `plant_field` writes only that field's stand (plus its own seed/ledger consequences) | `applyPlantCompletion` maps the one `field` index (`src/farmbench/engine/crop-completion.ts:784-1163`); zoned path fans out only zones of the requested field (`src/farmbench/engine/zone-fanout.ts`) | source-verified |
| 8.4 | **Hired crew-days do not substitute for an owned planter** | `bindRunnableCropWorkOrder` iterates only `state.machinery.machines` and owner/employed hands (`src/farmbench/tools/registry-work-order-zones.ts:274-526`); no contractor booking is read; `maybeActivateCropWorkOrder` is called with `requireRunnable: true` (`registry-work-order-planting.ts:1661-1663`; `registry-work-orders.ts:2656-2686`) | source-verified (finding CP-01) |
| 8.5 | **Labour is double-counted when a planter exists** | The plant order binds the farm's planter and operator and posts fuel/wear/wages through the scheduler; Night then charges the full contractor rate for the same planting (`coop-system.ts:1414-1454`) | source-verified (finding CP-02) |
| 8.6 | Rotation memory is respected | `collectPlantingWarnings`/rotation verdict and quality are computed from `field.fieldHistory` inside `createPlantingWorkOrder` (`registry-work-order-planting.ts:1493-1541`); `applyPlantCompletion` folds rotation/history into fitness (`crop-completion.ts:845-857`); a booking does not bypass them | source-verified |
| 8.7 | Seed inventory is respected | `requireSeedInventoryForPlantOrder` (`registry-work-order-planting.ts:1615-1617`); no booking path waives it | source-verified |
| 8.8 | The service is distinct from the other contractor services | Separate ids, pools, base rates and peaks in `CONTRACTOR_SERVICE_IDS`/`BASE_POOL_CREW_DAYS`/`PEAK_WEEK` (`contractor-capacity.ts:27-120`); `plant` and `drill` are separate pool keys (30 vs 20) even though both enable `plant_field` | source-verified |
| 8.9 | The plant booking's written window is the only thing tying it to the field work | `contractorBookingForPlanting` matches `item.supplierId === fieldId` and the window (`registry-work-order-planting.ts:276-315`) | source-verified |

## Full trace

- **Public tool / action / schema:** `hire_contractor { service:'plant', fieldId, startDay }`; `plant_field { fieldId, cropId, seedUnits, bookingId }`.
- **Registration / availability predicate:** machinery group (M/A/E, external labour) and field_work group (`'*'`).
- **Handler:** `hireContractorToolEntry.invoke`; `createPlantingWorkOrder`.
- **Engine mutation:** scheduled booking; plant work order; seed drawdown; `CropStand`.
- **Scheduler / Night caller:** scheduler binds owned machine/operator; Night settles the booking.
- **Persisted state / invariants:** `scheduled`, `workOrders`, `fields[].cropStand`, inventory; `assertScheduledItems`, `assertCropStands`, `assertWorkOrders`.
- **Observation / alert:** booking row (`observe-views.ts:5431-5505`); field stand and planting window; plant booking alert.
- **Ledger / NAV settlement:** seed expense at plant; contractor cost at Night.
- **Exact source symbols:** `bindRunnableCropWorkOrder`, `maybeActivateCropWorkOrder`, `activateCropWorkOrderCore`, `createPlantingWorkOrder`, `contractorBookingForPlanting`, `applyPlantCompletion`.
- **Evidence class:** source-verified.

## Assessment

**Fail.** Field binding, phase, rotation memory, seed inventory and service distinctness are correct. The machine/operator requirement is not: the booking is not a resource for `plant_field`, so hired crew-days do not substitute for an unavailable planter/operator. On the no-planter persona the plant queues forever (or is refused), and on a farm that owns a planter both the owned crew and the contractor fee are charged for one planting. This is the same root cause as CP-01 with its economic consequence CP-02.
