# Verification

## What was verified
- Every symbol named in prompt section 4 exists in current source: `orgChart`, `OWNER_SPAN_OF_CONTROL`, `FOREMAN_SPAN_OF_CONTROL`, `FOREMAN_TASK_ALLOWLIST`, `assertOrgHierarchy`, `assignReport`, `delegateWorkOrder`, `advanceDelegationNight`, `delegationView`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`engine/delegation.ts`); `hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `payrollPenaltyCents`, `workersCompClaimCents` (`engine/labour-management.ts`); `resignationRisk` (`engine/crew-morale.ts:13`); `advanceWorkerPerformanceNight`, `setAutonomyPolicy`, `delegationQuality`, `DEFAULT_PERFORMANCE_SCORE` (`engine/worker-performance.ts`); `gradeTaskWork`, `reliabilityScoreFor`, `DEFAULT_RELIABILITY_SCORE` (`engine/task-assignments.ts`); `setWorkerSpecialty`, `attemptCertification`, `setSpendLimit`, `setStandingDuty`, `advanceStandingDuties`, `workerSkillFactor`, `MAX_SPEND_AUTHORITY_CENTS` (`engine/workforce.ts`); `buyPPE` (`engine/labour-compliance.ts:471`); `settleWorkerPay` (`engine/labor.ts:351`); `payrollPenaltyNight` (`engine/finance/payroll-night.ts:19`); `createLaborSystem` (`engine/labor-system.ts:534`); `capacityResourcesForState`, `schedulableCrewSlots` (`engine/scheduler/capacity.ts`); `assertStandingDutiesState` (`engine/state/invariants-extra.ts:1501`); `buildObservation` (`engine/observe.ts:2931`); `postLedgerEntry` (`engine/ledger.ts:147`); `scoreFarmRun` (`engine/scoring.ts:1028`); `deriveConductProfile` (`runner/conduct.ts:392`); `delegationToolEntries`, `laborToolEntries`, `workforceToolEntries`.
- Delegation registry has one entry per tool with alias-complete args (`tools/registry/delegation.ts`).
- Foreman blocklist and allowlist are shared predicates (`engine/delegation.ts:506-534`).
- `OPERATOR_EXHAUSTED` recovery hint is `rest_worker`, which exists (`registry/delegation.ts:318`, `registry/labor.ts:790`) — CRE-02 resolved.
- `MANAGER_EXHAUSTED` hint `set_worker_schedule` exists (`registry/labor.ts:919`).
- `get_labour_compliance_status` omits unfiled markers/obligations (CRE-04).

## What was NOT verified
- No 365-day run, no dispatcher probe, no `bun test`, no check chain, no model provider, no lat CLI.
- Economic viability of a large crew (CRE-01) is unproven.
- Runtime behavior of Night payroll/penalty ordering beyond source reading.
- The single exported 10-hand headcount cap constant was not located; the reserve cap comment and owner span cite ten.

## rg queries used
- `export (const|function) (orgChart|OWNER_SPAN_OF_CONTROL|...|delegationView)` over `engine/delegation.ts`
- `hireMarketCandidate|hireMarketPoolSize|hireSurgeMultiplier|payrollPenaltyCents|workersCompClaimCents`
- `set_worker_schedule` over `src/farmbench/tools` (found `registry/labor.ts:919`)
- `rest_worker` over `src/farmbench/tools`
- `labour_filing_unfiled|unfiled` over `src/farmbench`
- `get_labour_compliance_status` over `tools/registry`

## Evidence summary
- Source-verified: registry wiring, hierarchy invariants, delegation gates, recovery hints, compliance-status omission.
- Committed-artifact: none used.
- Runtime-probed: none.
- Historical: prior CRE-01/CRE-04 notes used only as leads, then re-checked.

## Fixed setup
seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime not re-probed.
