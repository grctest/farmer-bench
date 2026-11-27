# Stage 5 — Operation and capacity

**Verdict:** Partially functional. Harvest work orders bind or queue with an activation path, use integer bushels, and completion is idempotent. Header width/speed do not drive capacity, the one-hour switch is not charged, and capacity inputs are caller-controlled.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `harvest_field` (`registry-work-order-harvest.ts`); `activate_work_order`, `schedule_work_order` etc.; schema `fieldId`, `machineId`, `operatorId`, `headerId`, `acres`, `implementWidthM`, `speedKmh`, `trafficOverride` (`input-schema-fallbacks.json#harvest_field`) | source-verified |
| Registration / availability | `schedulerToolEntries` (`tools/registry/scheduler.ts`), `fieldWorkToolEntries`; phase `M/A/E`; `TOOL_REGISTRY` unique (`registry.ts:432-441`) | source-verified |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts:184-...`): field/window/capacity gates, plan from caller width/speed (`:316-326`), header scope (`:336-345`); `maybeActivateCropWorkOrder` (`tool-domains` doc; `registry-work-orders.ts`) binds or queues with `enablingTool: activate_work_order` | source-verified |
| Engine mutation | `engine/scheduler/work-orders.ts#createWorkOrder/#activateWorkOrder/#advanceWorkOrder/#completeWorkOrder`; `engine/crop-completion.ts#applyHarvestWorkOrderCompletion` (`:1152+`); fuel/wear ledger in scheduler | source-verified |
| Scheduler / Night caller | `engine/scheduler/index.ts#createSchedulerSystem/#runScheduler` (`:703,994,1550,1674`); `machineCapabilityVerdict` gates dispatch (`engine/scheduler/machine-capability.ts:68-220`); tick order scheduler then machinery (`engine/tick.ts:30,35`) | source-verified |
| Persisted state + invariants | work order `machineId`, `operatorId`, `plan`, `effectData.headerId`, status; `assertStateInvariants` requires both machine and operator on active orders (`invariants.ts:462`) and unique IDs (`:795`) | source-verified |
| Observation / alert | proposed orders surface as `work_order` alerts naming `activate_work_order` (`engine/observe.ts#buildObservation`); breakdown pause alerts name `repair_machine` + `activate_work_order` (`obs` docs) | source-verified |
| Ledger / NAV settlement | harvest lot integer quantity `Math.round` (`harvest.ts:434-440`); `harvestToInventory` safe-integer check; sale via graded lot | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Harvest work order binds qualified operator + configured combine | `machineCapabilityVerdict` (`machine-capability.ts:68-220`), `operatorQualifiedForOperation` (`scheduler/index.ts`), `availableCrewHours` (`scheduler/capacity.ts`); `maybeActivateCropWorkOrder` | source-verified | Reachable / Executed | PASS |
| Scheduler queues with actionable activation path when busy | `maybeActivateCropWorkOrder` keeps `proposed` and returns `enablingTool: activate_work_order` (`tool-domains`/`registry-work-orders`); `autoResumeDecision` (`engine/scheduler/carry-over.ts`) called by night scheduler | source-verified | Executed / Observable | PASS |
| `HEADER_SWITCH_HOURS` consumed when switching headers | `machinery.ts:433,514-516`; only reported at `machinery-configure.ts:416`, distance added at `:383-388`; no operator-hour consumer | source-verified | Effective / Settled | **FAIL (F-02)** |
| Integer bushel accounting | `harvest.ts#harvestToInventory:434-440` rounds + safe-integer assert; `combineQuantityFactor` applied before rounding (`crop-completion.ts:1155-1160`) | source-verified | Settled | PASS |
| Idempotent completion | work-order terminal status filter (`work-orders.ts`), `combineLossApplied` guard (`machinery-system.ts:796`), notice dedupe `uniqueNoticeId` (`core/ids.ts`) | source-verified | Settled | PASS |
| Rejected work order rolls back rather than partially crediting grain | field pending gate (`registry-work-order-harvest.ts:92-101`), traffic/frost/header gates before `createOperationWorkOrder`; no inventory write on rejection path | source-verified | Effective | PASS |
| 6.1 m / 8 kph reaches capacity | caller args default 6 m / 6 kph (`registry-work-orders.ts:316-319`); `machinePhysicsForOrder` returns only weight/pressure/lane (`crop-operations.ts:96-144`); no `working_width_m` consumer in engine | source-verified | Effective | **FAIL (F-03)** |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (F-02/F-03) · Observable PASS · Settled PASS · Repeatable PARTIAL.

## Findings
F-02 (High), F-03 (High). See `findings-and-fixes.md`.
