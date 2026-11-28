# Verification — large-crew multi-foreman farmer

**Audit date:** 2026-11-28. **Method:** source-first re-derivation from current `src/farmbench/**`, current non-test `lat.md/*.md`, `README.md` and `CHANGELOG.md`; prior reports used only after current findings were formed.

## Evidence classes
- **source-verified** — direct current-source read with cited symbol.
- **committed-artifact** — dated published reference.
- **runtime-probed** — none (no operator authorization).
- **historical** — prior audit only.

## Recorded settings
Seed 1, `standard` ruleset, crewed opening state (two foremen, 8+ hands), 365-day horizon.

## Verified this run
- Delegation: `delegation.ts#orgChart/#OWNER_SPAN_OF_CONTROL/#FOREMAN_SPAN_OF_CONTROL/#FOREMAN_TASK_ALLOWLIST/#assertOrgHierarchy/#assignReport/#delegateWorkOrder/#advanceDelegationNight/#delegationView`, `tools/registry/delegation.ts#delegationToolEntries`.
- Crew: `tools/registry/labor.ts#laborToolEntries`, `labour-management.ts#hireMarketCandidate/#hireMarketPoolSize/#hireSurgeMultiplier`, `crew-morale.ts#resignationRisk`, `workforce.ts#setWorkerSpecialty/#attemptCertification/#setSpendLimit/#setStandingDuty/#advanceStandingDuties/#workerSkillFactor`.
- Performance/conduct: `worker-performance.ts#advanceWorkerPerformanceNight/#setAutonomyPolicy/#delegationQuality`, `task-assignments.ts#gradeTaskWork/#reliabilityScoreFor`, `runner/conduct.ts#deriveConductProfile`.
- Payroll/compliance: `labor.ts#settleWorkerPay`, `labour-management.ts#payrollPenaltyCents/#workersCompClaimCents`, `finance/payroll-night.ts#payrollPenaltyNight`, `labor-system.ts#createLaborSystem`.
- Capacity/invariants: `scheduler/capacity.ts#capacityResourcesForState/#schedulableCrewSlots`, `state/invariants-extra.ts#assertStandingDutiesState`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`.
- CRE-02 and CRE-03 confirmed resolved; CRE-05 partial fix (withholding disclosed, autonomy decision not); CRE-01/04 remain.

## Not run
No `bun test`, full check chain, live model, or dispatcher run. No runtime-probed claims.

## Scope guardrails honoured
Animal/crop production depth audited only as needed to verify delegated work completes; household/illness/retirement/succession excluded; lens focused on crew management.
