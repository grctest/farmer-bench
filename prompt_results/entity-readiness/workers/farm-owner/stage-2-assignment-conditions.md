# Stage 2: Best and worst assignment and working conditions

## Auditor stance

Persona: seed `farmbench-audit-049-owner` (analysis only, not executed), ruleset `standard`, opening scenario = owner-only farm with `W-owner` as the sole worker and zero cash wage bill, horizon 365 days / M-A-E-N. The owner is a daily working resource, not a household simulation.

**Stage verdict: Functional.** Evidence class: source-verified unless a row says otherwise. No runtime probe was run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner_operator band | OWNER_OPERATOR_BANDS (labor.ts:289-292) from catalog/data/labour/labour.json owner_operator | source-verified | maxHoursPerDay 12, overtimeMultiplier 1.5; source of truth is the catalog |
| 12 h cap and overtime | withinOperatorDailyShiftCap (labor.ts:337-348); updateWorkerDay (:112-132) | source-verified | hours <= shift*1.5 gate; pay = regular + overtime x multiplier |
| Zero hired farm | crewStrategyHint (labour-management.ts:159-166); phaseCapacity (scheduler/capacity.ts:298) | source-verified | solo run explicitly viable, owner capacity still contributes |
| Skill and exemption | workerSkillFactor (workforce.ts:1114); operatorQualifiedForOperation owner branch (scheduler/index.ts:270-296) | source-verified | owner bypasses hired specialty/cert floors but not fatigue, injury or haul CDL gate |
| Fatigue accrual | fatigueGainForHours / updateWorkerDay (labor.ts:104-109,112-132) | source-verified | 5 points per hour above 8, clamped to 100 |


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

The owner is exempt from hired certification and specialty binding but the owner branch of `operatorQualifiedForOperation` checks `isOwnerUnavailable`, `ownerWorkOutcome`, wellbeing fatigue >= 90, and the haul road-distance gate with `certifications: []`. Overtime is not a caller-supplied label: it is read from the catalog band.

## Stage findings and fixes

- OWN-04 (Low): 12 h / 1.5x band provenance is estimate/low in labour.json; fix by calibrating or documenting provisional status at src/farmbench/catalog/data/labour/labour.json.

## Positive / negative regression scenarios

- Positive: the named worker reaches the stage through the public tool and the documented state mutation is observed in source.
- Negative: the named gate rejects with its specific code and leaves cash, ledger and worker state unchanged.
- Probe status: **not run**; conclusions are source-derived only.
