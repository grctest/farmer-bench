# Stage 9 — Operator duties and interaction with crops, herds, machines and stakeholders

**Stage verdict: Partially functional.** Operator work reaches crop/inventory engines through work-order completion and machinery effects; observation discloses skill/certs/fatigue/qualified operations and cold-start risk, but not wage, no-show risk, specialty or hours used, and the advertised "cold-start delay" is a breakdown-risk uplift.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| Crop work orders change crop state | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `scheduler/index.ts:672-678` | source-verified | Effective pass |
| Hauling changes inventory / grain lots | `src/farmbench/engine/elevator.ts#truckLoadsForBushels`; `scheduler/index.ts#isHaulOperation:309-327,730-738` | source-verified | Effective pass |
| `checkMachineConfigure` / calibration gate setup | `machinery.ts#checkMachineConfigure`; `machinery-system.ts:615-699`; `registry-work-order-activation.ts:146-149` | source-verified | Effective partial |
| Cold start delays first job of a day | `machinery-system.ts:181-252` (probability uplift only) | source-verified | **Not implemented as stated** (EO-10) |
| Observation reports operator skill, certs, fatigue, next enabling tool | `observe-views.ts#crewReadiness:1917-1937`; `observe-views.ts:2093-2108` | source-verified | Partial (EO-04, EO-12) |
| Observation omits wage/no-show/specialty/hours | `observe.ts#CrewReadinessObservation:733-752`; `observe-alerts.ts#crewPayRampProjection:1487-1493` | source-verified | EO-07, EO-12 |

## Full end-to-end trace

**Public tool / action + exact schema.** `create_planting_work_order`, `create_spray_work_order`, `create_harvest_work_order`, `activate_work_order`, `delegate_work_order`, `assign_task`, `get_observation`, `get_work_orders`, `get_action_capacity`, `get_machine_status`. Generated schemas include `field_id`, `machine_id`, `operator_id`, `work_order_id`, `implement_id`, `header_id`, `distanceKm`.

**Registration / availability predicate.** Work-order variants are registered via `registry-work-orders.ts` and siblings (`registry.ts:133-136`); field-work tools via `fieldWorkToolEntries` (`registry.ts:134`). No hidden state beyond existing machine/field; `availableToolsForState` applies domain prerequisites only.

**Handler.** `create*WorkOrder` builds a `proposed`/`queued` order; `activate_work_order` binds qualified operator and machine (`registry-work-order-activation.ts:100-372`); `runScheduler` progresses it (`scheduler/index.ts:468-679`) and calls `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` / zone commits on completion (`scheduler/index.ts:10-12,632-658`).

**Engine mutation.** Crop stand/quality, inventory lots, machine wear/fuel and work-order status are mutated in one pass (`scheduler/index.ts:591-670`; `machinery-system.ts:170-259`). Haul uses `effectData.kind === 'haul_grain'` with `dest` for distance (`scheduler/index.ts:295-304,730-738`).

**Scheduler / Night caller.** Scheduler runs 4th, machinery 9th, labor 10th in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`). Night passes advance work windows, compliance and delegation (`labor-system.ts:582-614`).

**Persisted state + invariants.** `state.workOrders`, `fields`, `inventory`, `machinery.machines`, `labour.workers`, `workerSeams`; invariants check `operation`/`effectData.kind` coupling, inventory bounds, unique bound operators (`invariants.ts:11`, `invariants-foundation.ts`).

**Observation / alert.** `buildObservation` projects work orders with gate truth (`observe-views.ts:1983-2015`), crew readiness (`1917-1937`), infrastructure cold-start risk (`observe.ts:1433-1441`), opportunities with `tool`/`requires`/`label` (`observe.ts:1731`), and paused-work alerts with enabling tools for breakdown/weather/zone (`observe-views.ts:2063-2108`).

**Ledger / NAV settlement.** Scheduler posts fuel and wear; crop completion settles into inventory valued by `scoring.ts`; payroll pays operators separately (Stage 6). Haul grain delivery feeds elevator lots rather than contractor revenue.

**Exact source symbols.** `scheduler/index.ts#runScheduler:369`, `#operatorQualifiedForOperation:239`, `#isHaulOperation:310`; `crop-completion.ts#applyCropWorkOrderCompletion`; `machinery-system.ts#regimeFuelUplift`/calibration pass; `observe-views.ts#crewReadiness:1917`, `#buildAlerts:2044`; `observe.ts#CrewReadinessObservation:733`.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

EO-04 (Medium), EO-07 (Medium), EO-10 (Low), EO-12 (Low). See `findings-and-fixes.md`.
