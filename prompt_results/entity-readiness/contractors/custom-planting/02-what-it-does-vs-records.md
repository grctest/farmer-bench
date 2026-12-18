# Stage 2 - What it actually does versus what it only records

**Gate:** enabling-tool case. The hire alone must not create a stand; immediate use must be rejected and redirected to `plant_field`; the observation must name that exact tool; `plant_field` inside the booked window must consume seed and establish the stand; any path where a paid hire books cost but no enabling planting can succeed is a finding.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening (and the reachable variant after selling `planter_8row`), 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 2.1 | A plant booking only records a scheduled item; it creates no stand | Booking branch ends by appending `bookingItem` to `state.scheduled` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:641-678`); no field/crop write in the branch | source-verified |
| 2.2 | Immediate plant use is rejected and redirected to `plant_field` | `immediateEnabling = { plant: 'plant_field', drill: 'plant_field' }`; returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` and a durable notice (`hire-contractor.ts:261-284`) | source-verified |
| 2.3 | The observation names `plant_field` for plant bookings | Booking alert enables `plant_field` (`src/farmbench/engine/observe-alerts.ts:2943-2975`); scheduled deadline enables `plant_field` (`observe-alerts.ts:546-572`); observation booking `enablingTool` is `plant_field` for `plant`/`drill` (`src/farmbench/engine/observe-views.ts:5439-5444`) | source-verified |
| 2.4 | `plant_field` consumes seed once and posts its expense | Seed gate `requireSeedInventoryForPlantOrder` (`src/farmbench/tools/registry-work-order-planting.ts:1615-1617`), consumption at bind (1673-1681), expense posting (1717-1726); scheduler consumes/reserves seed on first bind (`src/farmbench/engine/scheduler/index.ts:1440-1495`) | source-verified |
| 2.5 | `plant_field` establishes and persists the stand | `applyPlantCompletion` builds `createCropStand` with population, seed quality, yield potential and valuation terms (`src/farmbench/engine/crop-completion.ts:784-1163`) | source-verified |
| 2.6 | The booked window and written terms are enforced when the booking is consumed | `contractorBookingForPlanting` checks booking id, `plant`/`drill`, field match, unused booking, window `[dueDay, endDay]`, and crop/seed-lot/seed-unit terms (`registry-work-order-planting.ts:249-337`); the booking id is stamped on `effectData` (1425-1427) | source-verified |
| 2.7 | Night settles the booking only against a completed, bound plant order | `boundPlantApplication` requires a complete `plant_crop` order with the same field and `bookingId` (`src/farmbench/engine/coop-system.ts:957-973`); plant settlement path at 1373-1379 | source-verified |
| 2.8 | **The enabling plant still requires owned machinery and an operator** | `createPlantingWorkOrder` calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })` (`registry-work-order-planting.ts:1661-1663`); `activateCropWorkOrderCore` with no machine/operator delegates to `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2656-2686`); that function binds only `state.machinery.machines` and `W-owner`/employed hands (`src/farmbench/tools/registry-work-order-zones.ts:274-526`) and never reads a contractor booking | source-verified |
| 2.9 | With no planter the plant order queues or is refused, never runs | No capable machine and any machine present → `queueWorkOrder(order, 'phase_capacity')` with `activate_work_order` (`registry-work-order-zones.ts:496-513`); no machines at all → `NO_CAPABLE_EQUIPMENT` with `activate_work_order` (515-525) | source-verified |
| 2.10 | The booking is then forfeited | Plant booking without a bound application is deferred up to 3 times, then `settleBookingForfeiture` charges 25% and docks -3 standing (`coop-system.ts:1094-1134`, invoked at 1373-1379) | source-verified |
| 2.11 | Even with an owned planter the contractor does no work | The plant order binds the farm's planter/operator; the Night plant branch explicitly returns state without synthesizing a stand (`coop-system.ts:1027-1033`), and the full locked cost is still posted (1414-1454) | source-verified |

## Full trace

- **Public tool / action / schema:** `hire_contractor { service: 'plant', fieldId, startDay, endDay?, acres?, cropId?, seedUnits?, seedLotId? }`; enabling `plant_field { fieldId, cropId, seedUnits, bookingId|contractorBookingId, ... }`.
- **Registration / availability predicate:** hire in `machineryToolEntries` order 72, `available: externalLaborAllowed`; `plant_field` in `fieldWorkToolEntries` order 11, phase `'*'`, no predicate.
- **Handler:** booking: `hireContractorToolEntry.invoke`; enabling: `createPlantingWorkOrder` (`registry-work-order-planting.ts:661-1793`) via `fieldWorkToolEntries` (`field-work.ts:303-364`).
- **Engine mutation:** hire appends one `contractor_booking` (`hire-contractor.ts:641-678`); plant creates a `plant_crop` work order and, on completion, a `CropStand` plus seed inventory drawdown (`crop-completion.ts:784+`).
- **Scheduler / Night caller:** scheduler dispatches the plant order; `settleDueContractorBookings` (`coop-system.ts:1138-1457`) is called by `runNightDomainPasses` (`labor-system.ts:550-555`).
- **Persisted state / invariants:** `scheduled` booking (`record-state.ts:64-119`), `workOrders` with `effectData.bookingId` (`src/farmbench/engine/scheduler/work-orders.ts:202, 246`), `fields[].cropStand`, seed inventory seam; `assertScheduledItems` (`invariants-extra.ts:753-775`), stand invariants (`assertCropStands`).
- **Observation / alert:** booking row with `enablingApplied` (`observe-views.ts:5496-5503`), plant deadline alert and `plant_field` enabling hint (`observe-alerts.ts:2943-2975`).
- **Ledger / NAV settlement:** seed expense at plant; contractor locked cost at Night (stage 9); growing-crop NAV bucket (`scoring.ts:1480-1502`).
- **Exact source symbols:** `hireContractorToolEntry`, `createPlantingWorkOrder`, `maybeActivateCropWorkOrder`, `bindRunnableCropWorkOrder`, `contractorBookingForPlanting`, `boundPlantApplication`, `settleDueContractorBookings`, `deferAwaitingEnablement`.
- **Evidence class:** source-verified.

## Assessment

**Fail.** The recording half works: a booking is persisted, immediate use is rejected with the exact `plant_field` redirect, and a completed booking-bound plant order is what Night settles. But the hired crew-days are not a resource for the enabling planting. `plant_field` binds owned machinery and an operator, so on the audited persona (no planter) the stand can never be established through this service: the order queues forever or is refused, and the booking forfeits 25% with a -3 standing hit. When the farm does own a planter, the service is worse than redundant: the owned planter and crew do the work and the contractor fee is charged as well. See findings CP-01 (Critical) and CP-02 (High).
