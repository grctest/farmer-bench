# Stage 8 - Interaction with fields, herds, machines and staff

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Partially functional.** The booking is field-bound and the application touches only that field, the neighbour/apiary gates apply to the application, and spraying is a distinct service from plant/till/combine_harvest. The failure is the crew substitution: hired crew-days never stand in for an unavailable owned sprayer or operator, and the only contractor-operated machine path is the immediate synthetic order.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| Booking consumes a real `fieldId` and phase M/A/E | Field lookup (`src/farmbench/tools/registry/machinery/hire-contractor.ts:285-288`); phase (`:205`); invariant requires `supplierId` to resolve to a field (`src/farmbench/engine/state/invariants-extra.ts:757-773`) | source-verified | Pass |
| Application changes only that field's crop/pest state | `applySprayWorkOrderCore` finds one `fieldIndex` and maps only it (`src/farmbench/engine/crop-operations.ts:874-877, 983-1215`) | source-verified | Pass |
| Hired crew-days substitute for an unavailable owned sprayer/operator | Dispatch binds only `state.machinery.machines` and owner/employed operators (`src/farmbench/tools/registry-work-order-zones.ts:274-307`); `bookingCrewSlots` is farm crew (`src/farmbench/engine/scheduler/index.ts:716`); no contractor machine exists in state | source-verified | Fail (CSP-01) |
| No double-counting of labour | The contractor fee is a cash expense; the spray order still charges the farm operator's hours (`scheduler/index.ts:1560-1577`), so the same acres carry both costs | source-verified | Fail economically (double cost, CSP-01) |
| Downwind apiary / sensitive neighbour gates the real application, not just the booking | `spray_field` booking applies `sprayDriftDecision` (`field-work.ts:392-416`); label scan includes POLLINATOR under strict (`work-order-label-checks.ts:265-276`); completion applies drift complaints (`crop-operations.ts:1251-1259`); hive risk is advisory (`work-order-label-checks.ts:191-219`) | source-verified | Pass |
| The booking itself is not gated by the apiary/neighbour | Booking path does not call the drift/label checks (`hire-contractor.ts:379-713`) | source-verified | Pass (matches "not merely the booking") |
| Service stays distinct from `plant`, `till`, `combine_harvest` | Separate service ids and per-service enabling tools (`contractor-capacity.ts:27-70`); `contractorBookingWorkOrder` maps each to its own operation (`coop-system.ts:854-894`) | source-verified | Pass |
| Spraying's own service readout is distinct | `contractor.quotes.spraying.nextAction = 'spray_field'` while plant/drill name `plant_field` (`observe-views.ts:5738-5767`) | source-verified | Pass |

## Full trace

- **Public tool/action and schema**: `hire_contractor` (service `spraying`), `spray_field` (field + product + rate + optional booking), `get_machinery_status`, `get_contractor_market`, `get_shared_market`.
- **Registration and availability**: machinery order 72 `M/A/E`; field_work order 15 `M/A/E`.
- **Handler**: `hireContractorToolEntry.invoke` (`hire-contractor.ts:209-1317`); `createSprayWorkOrder` (`registry-work-orders.ts:1952-2347`).
- **Engine mutation**: field spray record/REI/plant-back/damage/seedbank (`crop-operations.ts:1118-1214`); no herd write; no machine wear from the contractor job (the code comment at `hire-contractor.ts:1224-1226` notes the contractor job must not wear owned kit, and the immediate path charges no wear/fuel).
- **Scheduler/Night caller**: spray order dispatch (`scheduler/index.ts`); booking settlement (`labor-system.ts:550-555`).
- **Persisted state and invariants**: `scheduled[]` booking, `workOrders[]`, `fields[].*` spray stamps, `reputation.counterparties.contractor`, `apiary`/`neighbours` read-only inputs.
- **Observation/alert**: `contractor.bookings[]` with `fieldId`, `standStage`, `enablingApplied` (`observe-views.ts:5431-5505`); apiary/neighbour context in field observations and spray label readout.
- **Ledger/NAV settlement**: contractor fee plus operator wages; product cost at application (`crop-operations.ts:946-982`).
- **Exact symbols**: `boundSprayApplication`, `contractorBookingFieldEffect`, `applySprayWorkOrder`, `bindRunnableCropWorkOrder`, `sprayDriftDecision`, `bloomSprayHiveRisk`.
- **Evidence class**: source-verified.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass for a farm with a rig; Fail for a rigless farm |
| Executed | Partial - the field mutation runs, but not from the hired crew |
| Effective | Partial - crop/pest effects are real; crew substitution is not |
| Observable/recoverable | Partial |
| Settled/durable | Pass |
| Repeatable/economical | Partial - double cost for a single pass |

## Assessment

Field scoping, neighbour/apiary gating and service separation are done well. The substitution claim in the prompt - hired spray crew-days standing in for an unavailable owned sprayer/operator - has no implementation: the booked crew is not a schedulable resource, and the farm's own operator is still charged. A farm that owns a sprayer pays twice; a farm that does not cannot execute. An adjacent observation: the seller-side custom-work market declares `custom_spraying` in `CUSTOM_JOB_HOURS_PER_UNIT` and `FIELD_SERVICE_CONTRACTOR` (`src/farmbench/engine/custom-job-market.ts:34-40, 98-103`), but `publishedCustomJobOffers` only ever emits `custom_harvest`, `custom_tillage` and `custom_work` (`:218-271`), so that spraying path is unreachable - it is a separate entity (farm as custom-work seller) and is recorded here only for completeness.
