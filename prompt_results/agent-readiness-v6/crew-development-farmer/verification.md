# 55 Verification

Runtime: **not re-probed** — no tests, lint, typecheck, `lat check`, scripts, or providers were run (operator constraint). Every claim is source-verified (current code traced), historical (prompt-note CW/CW-01/CW-03 status, re-derived), or committed-artifact (README reference profits).

## Symbol existence (source-verified, grep/read)
- Registry: `workforceToolEntries` (`registry/workforce.ts`), `laborToolEntries` incl. `get_hire_market` (`registry/labor.ts:904`), `laborTrainingToolEntries` (`registry/labor-training.ts`), `laborPerformanceToolEntries` (`registry/labor-performance.ts`), `delegationToolEntries` (`registry/delegation.ts`) — all present, single entries; duplicate names throw at registry construction (`registry.ts:644-646`).
- Engine: `WORKER_SPECIALTIES`, `setWorkerSpecialty`, `attemptCertification`, `setSpendLimit`, `withinSpendAuthority`, `setStandingDuty`, `advanceStandingDuties`, `workerSkillFactor` (`engine/workforce.ts`); `trainWorker`, `hireMarketCandidate/PoolSize`, `hireSurgeMultiplier` (`labour-management.ts`); `onboardingRampDays` (`labour-ramp.ts`); `moraleBand`, `resignationRisk` (`crew-morale.ts`, imported by worker-performance); `advanceWorkerPerformanceNight`, `performanceScore`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `delegationQuality` (`worker-performance.ts`); `reliabilityScoreFor`, `rollWorkerReliabilityNight`, `gradeTaskWork` (`task-assignments.ts`); `delegateWorkOrder`, `advanceDelegationNight` (`delegation.ts`); `createLaborSystem` (`labor-system.ts`, wired in `systems.ts:193`); `operatorQualifiedForOperation`, `runScheduler` (`scheduler/index.ts`); `capacityResourcesForState` (`scheduler/capacity.ts`, reserves duty hours `:573`); `assertStandingDutiesState` (`invariants-extra.ts:1542`, called from `invariants.ts:147`); `postLedgerEntry` (`ledger.ts`); `computeNav` (`scoring.ts:782`); `deriveConductProfile` (`runner/conduct.ts`, consumes delegationQuality per lat doc).

## Live-caller checks (source-verified)
- `advanceStandingDuties` ← `advanceDelegationNight` (`delegation.ts:424`) ← `createLaborSystem` Night paths (`labor-system.ts:826,940,956`).
- `withinSpendAuthority` ← delegation (`delegation.ts:704`) + scheduler (`scheduler/index.ts:376`) — see CW-55-A1 principal mismatch.
- `workerSkillFactor` ← harvest settlement (`crop-completion-harvest.ts:1255`).
- `attemptCertification` ← `manage_workforce certify` + `train_worker` cert branch.
- `coach/warn/setAutonomyPolicy` ← `laborPerformanceToolEntries` only (mutations are the tools themselves; scores consumed by Night + skill factor).

## Open-item disposition
- CW-01: **resolved** (source) — `MAX_SPEND_AUTHORITY_CENTS` enforced.
- CW-02: **still open** (source) — cert-free specialty qualification for non-spray ops.
- CW-03: **resolved** (source) — unique completion/notice ids, interval guard.

## What would be needed to upgrade verdict
Fixed-seed (`--seed 1`) public-dispatcher probe (operator-authorised only): hire→specialty→train→certify→spend-limit→delegate→roster→Night→review→payroll over ≥2 cycles + year boundary, asserting ledger/NAV invariance. Not run here.
