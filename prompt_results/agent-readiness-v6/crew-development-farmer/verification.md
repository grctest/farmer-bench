# Verification - crew-development farmer

## What was done

- Read the non-test `lat.md/` docs, `README.md` and `CHANGELOG.md`.
- Traced the workforce loop from the tool registry through handlers, engine helpers, the labor/ delegation Night passes, scheduler qualification, observation and ledger.
- Re-derived prior findings; CW-01 and CW-03 dropped as resolved, CW-02 kept as F-CW-01, CD-M2/M3/L1/L2 re-verified.

## What was not done (and why)

- No `bun test`, full `check` chain or `lat check` (re-run rules).
- No live model provider and no dispatcher probe: runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` edits; only this target folder was written.

## Fixed setup record

Seed `1`; ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); 365-day / 1,460-tick horizon. Recorded for a future authorized probe; none was run.

## Evidence classes

- **source-verified** - all stage rows and findings.
- **committed-artifact**, **runtime-probed** - none.
- **historical** - prior audit ids as hints only.

## Environment limitations

No mount `EIO` encountered.

## Source map

- Tools: `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, `#laborToolEntries` (`labor.ts`), `#laborTrainingToolEntries`, `#laborPerformanceToolEntries`, `#delegationToolEntries`.
- Engine: `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `#setWorkerSpecialty`, `#attemptCertification`, `#setSpendLimit`, `#withinSpendAuthority`, `#setStandingDuty`, `#advanceStandingDuties`, `#runDutyRound`, `#workerSkillFactor`; `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, `#performanceScore`, `#delegationQuality`, `#coachWorker`, `#warnWorker`, `#setAutonomyPolicy`; `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `#advanceDelegationNight`, `#verifyTask`; `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor`, `#gradeTaskWork`, `#rollWorkerReliabilityNight`; `src/farmbench/engine/labour-management.ts#trainWorker`, `#hireMarketCandidate`; `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`; `src/farmbench/engine/crew-morale.ts#moraleBand`, `#resignationRisk`.
- Scheduler: `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `#runScheduler`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`.
- Cross-cutting: `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/conduct.ts#deriveConductProfile`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`.

## Not covered

Runtime dispatcher behavior, seed-level profitability and full-year completion were not probed.
