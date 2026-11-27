# Stage 2: Best and worst assignment and working conditions

## Auditor stance

Persona: seed `farmbench-audit-049-operator` (analysis only, not executed), ruleset `standard`, opening scenario = owner plus hired operators as default capacity, horizon 365 days / M-A-E-N. Operator is working capacity only; no off-duty simulation.

**Stage verdict: Functional.** Evidence class: source-verified unless a row says otherwise. No runtime probe was run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Spray cert gate | SPRAY_REQUIRED_CERTIFICATION / WPS_REQUIRED_CERTIFICATION (scheduler/index.ts:178,184) | source-verified | both required in operatorQualifiedForOperation (:370-377) |
| Haul gate | HAUL_MIN_SKILL = 0.5 (:181); FARM_CDL_EXEMPT_MILES = 150 (task-assignments.ts:202) | source-verified | skill floor plus CDL-or-exemption (:379-393) |
| Specialty floor | WORKER_SPECIALTIES.machine_operator.minSkill = 0.6 (workforce.ts:32); SPECIALTY_FOR_OPERATION (scheduler/index.ts:234) | source-verified | mapped operations require specialty and floor (:332-356) |
| Shift cap | workerAvailable hours <= shift*1.5 (labor.ts:275); withinOperatorDailyShiftCap (:337-348) | source-verified | whole-day accumulation prevents splitting |
| Calibration/cold start | no cold-start or calibration gate found in cited scheduler/index.ts | source-verified absence | interaction not verifiable in cited files |


## Complete trace (all gates, source-verified)

| Gate | Evidence |
|---|---|
| Exposed | `laborToolEntries` (src/farmbench/tools/registry/labor.ts:305) publishes `hire_worker`, `promote_worker`, `rest_worker`, `rest_until_fit`, `assign_task`; payroll entries in tools/registry/labor-payroll.ts, performance entries in labor-performance.ts, delegation entries in delegation.ts, workforce entries in workforce.ts. All are imported into `TOOL_REGISTRY` (tools/registry.ts:147, :578) with unique-name assertion (:635-644). `providerVisibleTools` (:736) hides placeholders only; `exportToolSchemas` (:802) publishes schemas. |
| Reachable | `availableToolsForState` (tools/registry.ts:714) applies phase and `available`/`prerequisite` predicates: `hire_worker` requires `externalLaborAllowed` (labour-management.ts:154), delegation tools are gated on a first hire, `rest_worker` on an employed hand, `rest_until_fit` on owner unavailability. Dispatcher path: runner/dispatcher.ts:832/857/915; validation tool-validation.ts:39; alias normalization tools/registry-types.ts:325. |
| Executed | Handlers call real engine functions: `hireWorker`/`hireMarketCandidate` (labour-management.ts:22,717), `installSeam`, `settleWorkerPay` (labor.ts:169), `updateWorkerDay` (labor.ts:112), `verifyTask`/`delegateWorkOrder` (delegation.ts:212,582), `setAutonomyPolicy` (worker-performance.ts:191). Night: `createLaborSystem` (labor-system.ts:719) -> `runNightDomainPasses` (:678 called :1256) -> pay/injury/quit/morale passes. |
| Effective | `workerAvailable` (labor.ts:270) gates employed && no injury && fatigue<90 && hours<=shift*1.5. `operatorQualifiedForOperation` (scheduler/index.ts:270-394) gates owner exemption, foreman blocklist, specialty, spray certs, haul skill/CDL and spend authority. `capacityResourcesForState` (scheduler/capacity.ts:194) derives crew and owner multiplier. Pay posted once per Night via `postLedgerEntry`; `settleWorkerPay` zeroes accrued pay and records `lastSettledPayCents`. |
| Observable/recoverable | `buildObservation`/observe-views.ts:2564-2718 publishes role, fatigue, wage, no-show, cdl exemption, span, allowlist, review scores. `get_owner_status` (tools/registry/observe.ts:1532) publishes owner status. Rejections are specific codes (`OPERATOR_EXHAUSTED`, `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `SPAN_EXCEEDED`, `VALIDATION_ERROR`, `WAGE_OUT_OF_BAND`, `INSUFFICIENT_FUNDS`, `APPROVAL_REQUIRED`) and are non-destructive in the cited branches. |
| Settled/durable | Wages and hiring costs post via `postLedgerEntry` with cash derived from ledger balance; owner labour is unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`, labor.ts:280; `ownerLaborCostCents` always 0, :414). `assertStateInvariants` (engine/state/invariants.ts) covers seams. Runtime survival across a tick/year boundary was NOT probed. |
| Repeatable/economical | Night fatigue recovery `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (labor.ts:141); deterministic quit draw (labor-system.ts:981-990). No fixed-seed 365-day run was executed. |

All rows are **source-verified** by direct file read. **No runtime probe was run**; prior audit folders are **historical** and were not used as evidence.


## Stage-specific trace

All qualification gates are enforced in `operatorQualifiedForOperation` at binding time, not merely warned. Cold-start/overdue-calibration interaction was not found in the cited scheduler file and is recorded as unverified.

## Stage findings and fixes

- OPE-04 (Low): prompt claims scheduler-level cold-start/calibration interaction; no such gate found in scheduler/index.ts. Fix: cite the actual machinery-system symbol or remove the claim.

## Positive / negative regression scenarios

- Positive: the named worker reaches the stage through the public tool and the documented state mutation is observed in source.
- Negative: the named gate rejects with its specific code and leaves cash, ledger and worker state unchanged.
- Probe status: **not run**; conclusions are source-derived only.
