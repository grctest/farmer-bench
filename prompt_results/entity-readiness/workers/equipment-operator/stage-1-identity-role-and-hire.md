# Stage 1: Identity, role string and how the agent hires it

## Auditor stance

Persona: seed `farmbench-audit-049-operator` (analysis only, not executed), ruleset `standard`, opening scenario = owner plus hired operators as default capacity, horizon 365 days / M-A-E-N. Operator is working capacity only; no off-duty simulation.

**Stage verdict: Partially functional.** Evidence class: source-verified unless a row says otherwise. No runtime probe was run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Default hireable role | hire_worker (tools/registry/labor.ts:332): role read via stringArg with default operator | source-verified | omitting role yields operator |
| Role string | WorkerRole union (labour-management.ts:131-137) | source-verified | exactly `operator` |
| Catalog key mismatch | ROLE_WAGE_BAND.operator = machinery (labour-management.ts:139-146); labour.json machinery band 1800-3200 | source-verified | mismatch is HANDLED, not a defect; prompt claims 1500-3200 validation |
| Hire validation | tools/registry/labor.ts:388-442 (skill 0.3-2 default 1), :441-469 (wage band), :470-483 (shift <=12 default 8), :497-530 (reliability 0.6-0.98), :531-543 (no-show 0-0.4), :563-576 (workersComp default true) | source-verified | handler-enforced; morale 75 and fatigue 0 at creation (:585-600) |
| Immediate availability | workerAvailable (labor.ts:270) after hireWorker (labour-management.ts:22) | source-verified | employed WorkerState visible to scheduler |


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

The `machinery`/`operator` key mismatch is resolved by `ROLE_WAGE_BAND`, so operator hires resolve the correct 1800-3200c band. The prompt's 1500c lower bound belongs to the `field` band, not the operator band.

## Stage findings and fixes

- OPE-01 (Low): prompt states wage validation 1500-3200c; source validates the machinery band 1800-3200c. Fix prompt/docs at src/farmbench/catalog/data/labour/labour.json and src/farmbench/engine/labour-management.ts:139.
- OPE-02 (High): hire_worker description advertises "optional certifications like sprayer_applicator, wps_handler", but the handler rejects any non-empty certifications array (tools/registry/labor.ts:481-497) requiring the paid exam. Fix: correct the tool description or allow a priced declared-cert path; positive regression = exam-earned cert accepted, negative = declared cert rejected with VALIDATION_ERROR.

## Positive / negative regression scenarios

- Positive: the named worker reaches the stage through the public tool and the documented state mutation is observed in source.
- Negative: the named gate rejects with its specific code and leaves cash, ledger and worker state unchanged.
- Probe status: **not run**; conclusions are source-derived only.
