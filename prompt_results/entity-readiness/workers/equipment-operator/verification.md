# Verification — equipment operator (`operator`) audit

## Contract compliance

| Requirement | Status |
|---|---|
| Only `/workspace/farmer-bench` used; no web/network | complied |
| Full prompt `plan-prompt/workers-03-equipment-operator.md` read | complied (90 lines) |
| Deliverables only in `entity-readiness/workers/equipment-operator/` | complied |
| All non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read for design context | complied (`lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/` excluded from status) |
| Current map used (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) | complied |
| SOURCE-FIRST: findings derived from current `src/` before prior audits | complied; prior audits read only after source analysis |
| No `bun test`, no full check chain, no live providers, no dispatcher probes | complied; runtime marked **not re-probed** |
| Every material claim labelled source-verified / committed-artifact / runtime-probed / historical | complied in all stage docs |
| All 7 gates applied per stage | complied; each stage has an evidence matrix with gate column |
| Trace TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants | complied across stages 1–12 |
| Callers, rollback, duplicate registrations, schema parity, caller-controlled economics, units/integers, ID uniqueness, phase/horizon, tick persistence checked | complied |
| One overall verdict + separate technical/economic results | complied in `README.md` |
| Findings ranked C/H/M/L with exact fix + positive/negative regression | complied in `findings-and-fixes.md` |
| No source/tests/catalogs/config/lat.md or sibling folder modified | complied |
| Workers strictly working capacity; home/family/housing/off-duty out of scope | complied |

## Source symbols consulted (non-exhaustive, all `file:line` verified present)

- **Registry/dispatch:** `tools/registry.ts#TOOL_REGISTRY:380`, `#findTool:471`, `#availableToolsForState:498`, `#providerVisibleTools:520`, `#exportToolSchemas:586`, `#TOOL_BY_NAME:432`; `runner/dispatcher.ts#invokeTool:798`, `#invokeToolCore:881`, `#invokeBatch:1553`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys`.
- **Hire/skill/cert:** `tools/registry/labor.ts#hire_worker:94`, `#rest_until_fit:491`, `#get_hire_market:534`, `#assign_task:728`; `tools/registry/labor-training.ts#train_worker:26`; `tools/registry/workforce.ts#workforceToolEntries:30`; `engine/labour-management.ts#hireWorker:21`, `#externalLaborAllowed:128`, `#trainWorker:469`, `#payrollPenaltyCents:731`, `#workersCompPremiumCents:747`, `#workersCompFarmCostCents:786`; `engine/workforce.ts#WORKER_SPECIALTIES:28`, `#setWorkerSpecialty:505`, `#attemptCertification:529`, `#CERT_EXAM_IDS:642`, `#workerSkillFactor:650`.
- **Worker state/day/pay:** `engine/labor.ts#WorkerState:19`, `#updateWorkerDay:82`, `#settleWorkerPay:125`, `#failedReviewWithholdingCents:170`, `#workerAvailable:191`; `engine/labor-system.ts#rollInjury:110`, `#runNightDomainPasses:583`, `#createLaborSystem:623` (worker loop `:708-886`, comp/payroll `:920-1009`); `engine/crew-morale.ts#moraleBand:5`, `#resignationRisk:12`.
- **Scheduling/gates:** `engine/scheduler/index.ts#SPRAY_REQUIRED_CERTIFICATION:158`, `#HAUL_MIN_SKILL:161`, `#WPS_REQUIRED_CERTIFICATION:164`, `#slipForOperator:175`, `#FIELD_WORK_MIN_SKILL:206`, `#SPECIALTY_FOR_OPERATION:209`, `#operatorQualifiedForOperation:239`, `#runScheduler:369`, `#availableOperatorIds:1167`, `#createSchedulerSystem:1317`; `engine/scheduler/capacity.ts#capacityResourcesForState:80`, `#phaseCapacity:124`; `tools/registry-work-order-activation.ts:100-372`; `engine/task-assignments.ts#FARM_CDL_EXEMPT_MILES:174`, `#cdlGateForHaul:274`, `#noShowProbFor:394`, `#rollWorkerReliabilityNight:437`, `#rollTaskAttendance:479`, `#TASK_KIND_SPECS:40`, `#planChore:673`; `engine/safety.ts#evaluateWorkSafety:70`.
- **Delegation/performance:** `engine/delegation.ts#canSupervise:51`, `#orgChart:93`, `#verifyTask:191`, `#advanceDelegationNight:237`, `#FOREMAN_BLOCKED_OPERATIONS:304`, `#delegateWorkOrder:443`; `engine/worker-performance.ts#workerPerformanceTier:41`, `#taskReviewScore:85`, `#coachWorker:132`, `#warnWorker:163`, `#setAutonomyPolicy:191`, `#advanceWorkerPerformanceNight:232`; `tools/registry/delegation.ts#delegate_work_order:246`; `tools/registry/labor-performance.ts#laborPerformanceToolEntries:19`.
- **Payroll/finance/NAV:** `tools/registry/labor-payroll.ts#pay_payroll:18`, `#set_workers_comp:176`; `engine/finance/payroll-night.ts#payrollPenaltyNight:19`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#navCore`, `#computeNav:635`, `#outstandingObligationsCents:1015`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26`, `#runTick:80`.
- **Observation/invariants:** `engine/observe.ts#buildObservation`, `#CrewReadinessObservation:733`, `#WorkOrderObservation:796`, `#infrastructure:1433`; `engine/observe-views.ts#crewReadiness:1917`, `#workOrders:1983`, `#buildAlerts:2044`; `engine/observe-alerts.ts#crewPayRampProjection:1487`; `engine/state/invariants.ts#assertUniqueIds:789`; `engine/state/invariants-foundation.ts#assertWorkerSeams:386`.
- **Catalog:** `catalog/data/labour/labour.json:3-25`; `catalog/labour.ts#loadLabourMarketCatalog`; `tools/input-schema-fallbacks.json#hire_worker`.

## Gate-by-gate bottom line (aggregated across stages)

| Gate | Result | Reason |
|---|---|---|
| Exposed | Partially | One registry entry per operator tool, phase/domain correct, provider-visible; `hire_worker` schema omits `index` (EO-09). |
| Reachable | Partially | Hire/skill/cash/cert prerequisites are state-derived; activation trusts caller distance (EO-08); market-index path not exposed (EO-09). |
| Executed | Pass | Dispatcher validates/normalizes/idempotency, handlers mutate real state, scheduler and Night systems run. |
| Effective | Partially | Crop/inventory/wage/cert mutations are real; no-show on work orders (EO-03), specialty 0.6 floor (EO-06) and overtime/fatigue cycle (EO-05) are not fully effective. |
| Observable + recoverable | Partially | Codes and most alerts are specific; exhaustion recovery dead (EO-04), pay readout mislabeled (EO-07), operator fields missing (EO-12). |
| Settled + durable | Partially | Ledger and NAV survive ticks; unpaid wages omitted from liabilities (EO-02); no worker-field invariant (EO-11). |
| Repeatable + economical | Not verifiable | No authorized fixed-seed or second-season probe; source-only defects established (EO-01, EO-02, EO-05, EO-11). |

## Counts and top findings

- Critical 0 · High 3 (EO-01, EO-02, EO-03) · Medium 6 (EO-04–EO-09) · Low 3 (EO-10–EO-12).
- Top five: **EO-02** (NAV omits unpaid wages), **EO-03** (no-show not wired to work orders), **EO-01** (machinery/operator band mismatch), **EO-04** (dead exhaustion recovery), **EO-05** (fatigue/overtime cycle not reproduced).

## What was explicitly not claimed

- No runtime success, no seed-specific operator profitability, no "fully functional" stage based on source alone where a dispatcher path would be required, and no verification that a committed-artifact figure still matches today's source.
