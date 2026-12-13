# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified
  farm". Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.
- No mount errors were encountered while reading this project.

## What was verified

- Hiring: `src/farmbench/tools/registry/labor.ts:316-700`;
  `src/farmbench/engine/labour-management.ts:614-770`;
  `src/farmbench/engine/crew-morale.ts:13-16`;
  `src/farmbench/engine/labor-system.ts:900-920`.
- Org and delegation: `src/farmbench/engine/delegation.ts:20-230`, `:429-560`,
  `:686-779`; `src/farmbench/tools/registry/delegation.ts:29-350`.
- Workforce: `src/farmbench/engine/workforce.ts:63-70`, `:260-280`, `:850-990`;
  `src/farmbench/engine/state/invariants-extra.ts:1616`;
  `src/farmbench/engine/state/invariants.ts:150`.
- Performance: `src/farmbench/engine/worker-performance.ts:62-140`, `:375-400`;
  `src/farmbench/runner/conduct.ts:425`, `:488-490`.
- Payroll: `src/farmbench/engine/finance/payroll-night.ts:1-180`;
  `src/farmbench/engine/finance-system.ts:170-180`;
  `src/farmbench/tools/registry/compliance.ts:995-1020`;
  `src/farmbench/engine/observe-alerts.ts:3770-3810`.
- Capacity: `src/farmbench/engine/scheduler/capacity.ts:362-440`, `:500-585`, `:700-735`.
- Labour Night passes: `src/farmbench/engine/labor-system.ts:530-560`, `:640-660`,
  `:1190-1200`.

## What could not be verified

- The actual seed-1 large-crew run: hires, delegated completions, wages, NAV. No runtime probe was authorized.
- Withholding/failed-review wage holds, PPE injury effects, workers' comp premium-to-claim parity, and the exact seven-day deadline arithmetic.
- `fire_worker` severance/morale effects and worker id reuse.
- Full schema parity for every `manage_workforce` action.
- Round budgets and task truncation under a busy crew.

## Queries used

- `grep` over `src/farmbench` for `OWNER_SPAN_OF_CONTROL`, `FOREMAN_SPAN_OF_CONTROL`,
  `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `orgChart`,
  `assertOrgHierarchy`, `assignReport`, `delegateWorkOrder`, `advanceDelegationNight`,
  `delegationView`, `hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier`,
  `resignationRisk`, `advanceWorkerPerformanceNight`, `setAutonomyPolicy`,
  `delegationQuality`, `DEFAULT_PERFORMANCE_SCORE`, `gradeTaskWork`,
  `reliabilityScoreFor`, `DEFAULT_RELIABILITY_SCORE`, `deriveConductProfile`,
  `setWorkerSpecialty`, `attemptCertification`, `setSpendLimit`, `setStandingDuty`,
  `advanceStandingDuties`, `workerSkillFactor`, `MAX_SPEND_AUTHORITY_CENTS`, `buyPPE`,
  `settleWorkerPay`, `payrollPenaltyCents`, `workersCompClaimCents`, `payrollPenaltyNight`,
  `createLaborSystem`, `capacityResourcesForState`, `schedulableCrewSlots`,
  `assertStandingDutiesState`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`,
  `labour_filing_unfiled`, `rest_worker`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 3 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Prior-audit notes checked

- `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` and `MAX_SPEND_AUTHORITY_CENTS` exist
  (`delegation.ts:42`, `workforce.ts:68`).
- CRE-02 fixed: `rest_worker` recovery hint (`registry/delegation.ts:317`).
- CRE-03 confirmed: span and allowlist exported (`delegation.ts:35-42`, `:524-550`).
- CRE-04 invalidated: unfiled markers are surfaced (`compliance.ts:1006-1012`,
  `observe-alerts.ts:3784-3786`).
- CRE-01 remains open: crew economics unproven.
