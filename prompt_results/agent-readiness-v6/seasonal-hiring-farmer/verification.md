# Verification

Re-verification on **2026-12-29** against the current `src/farmbench` and `lat.md/` tree. No fixed-seed dispatcher probe, season run, `bun test`, live provider or full check chain was run. The only executables run were read-only module introspection and pure-function evaluation.

## Method

1. Read the design docs (non-test `lat.md/*.md`), plus `README.md` and `CHANGELOG.md`; `lat.md/machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `environmental-systems.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md`, `provenance-integrity.md`.
2. Traced every cited anchor in the current tree (`src/...ts#symbol`), counted identifier occurrences across `src/`, and confirmed file presence.
3. Read-only introspection with `bun -e` over `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, and `validateToolArgs`: duplicate registration, domain/action/phase, whether the generated schema admits each handler alias (camel and snake), provider visibility.
4. Pure-function evaluation of `onboardingRampDaysRemaining` to confirm the observation phase mismatch (F-03).
5. Evidence classes: `source-verified` for every claim except the committed baseline referenced in stage 7 (`committed-artifact`) and the prior audit trail (used as a lead only).

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/labour-management.ts#externalLaborAllowed` | yes | yes | yes | 15 |
| `src/farmbench/engine/labour-management.ts#hireMarketPoolSize` | yes | yes | yes | 7 |
| `src/farmbench/engine/labour-management.ts#hireMarketCandidate` | yes | yes | yes | 8 |
| `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` | yes | yes | yes | 9 |
| `src/farmbench/engine/labour-management.ts#hiringCostCents` | yes | yes | yes | 8 |
| `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` | yes | yes | yes | 8 |
| `src/farmbench/engine/labour-ramp.ts#onboardingRampDaysRemaining` | yes | yes | yes | 8 |
| `src/farmbench/engine/task-assignments.ts#planChore` | yes | yes | yes | 8 |
| `src/farmbench/engine/task-assignments.ts#rollTaskAttendance` | yes | yes | yes | 10 |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes | yes | 41 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/crew-morale.ts#moraleBand` | yes | yes | yes | 8 |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | yes | yes | yes | 19 |
| `src/farmbench/engine/labor.ts#updateWorkerDay` | yes | yes | yes | 19 |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes | yes | 6 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 6 |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | no (internal) | 4 |
| `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS` | yes | yes | yes | 6 |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | yes | yes | yes | 12 |
| `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` | yes | yes | yes | 8 |
| `src/farmbench/engine/labour-management.ts#workersCompClaimCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/labour-management.ts#setLabourReserve` | yes | yes | yes | 3 |
| `src/farmbench/engine/labour-management.ts#resolveNightEmergency` | yes | yes | yes | 5 |
| `src/farmbench/engine/labour-management.ts#reserveDrawCostCents` | yes | yes | yes | 2 |
| `src/farmbench/engine/labor-system.ts#rollWorkerIllness` | yes | yes | no (internal) | 2 |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` | yes | yes | yes | 7 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | 11 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/ledger.ts#accountBalanceCents` | yes | yes | yes | 519 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/state/invariants-foundation.ts#assertFoundationSeams` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | yes | 2 |

All 46 anchors resolve; no symbol is missing. `runNightDomainPasses` and `rollWorkerIllness` are intentionally internal (only the owning module calls them), not exported — not a defect (the prior report's "unexported anchor" rows were removed).

## Additional symbols resolved in this pass

- `src/farmbench/engine/labour-management.ts#hireMarketWageAskCents`, `#workersCompFarmCostCents`, `#NIGHT_EMERGENCY_KINDS`, `#NIGHT_EMERGENCY_HOURS`, `#HIRE_MARKET_BASE_COST_CENTS`
- `src/farmbench/engine/labor-system.ts#resolvePersistedNightEmergencies` (internal, 495), `#nightFatigueAfterRecovery`
- `src/farmbench/engine/labour-ramp.ts#elapsedHireDays`, `#onboardingHoursFactorForWorker`, `#ONBOARDING_HOURS_MULTIPLIER`
- `src/farmbench/engine/task-assignments.ts#unattendedLossCoverFactor`, `#reliabilityScoreFor`, `#gradeTaskWork`, `#choreHoursForWorkerOnDay`
- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`, `#crewHoursAfterReserves`, `#crewSlotsAfterReserves`
- `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection`, `#labourComplianceObservation`, `#labourReserveObservation`
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
- `src/farmbench/engine/workforce.ts#reserveHoursForState`
- `src/farmbench/engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS`
- `src/farmbench/tools/registry/labor.ts#onCallWageCents` (internal), `#UNATTENDED_LOSS...` via `unattendedLossCoverFactor`

## Registry / schema introspection (read-only, `bun -e`)

- Duplicate registration check: `TOOL_REGISTRY.filter(name===n)` returns exactly 1 for each of `hire_worker`, `get_hire_market`, `set_worker_schedule`, `fire_worker`, `assign_task`, `pay_payroll`, `set_workers_comp`, `set_labour_reserve`, `resolve_night_emergency`, `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations`, `get_observation`, `delegate_work_order`, `advance_one_day`.
  - Phases: `hire_worker` `M/A/E`; `get_hire_market` `*`; `set_worker_schedule` `M/A/E`; `pay_payroll` `M/A/E`; `set_labour_reserve` `M/A/E`; `resolve_night_emergency` `M/A/E`; `get_worker_performance` `*`; `get_action_capacity` `*`; `get_upcoming_obligations` `*`.
- Provider visibility: all 15 are in `providerVisibleTools()`.
- `validateToolArgs(hire_worker)` accepts camel and snake aliases (`hourlyWageCents`, `hourly_wage_cents`, `reliabilityScore`, `reliability_score`, `shiftHours`, `seasonPhase`, `candidateIndex`).
- `exportToolSchemas` for `hire_worker` is a closed schema (`additionalProperties: false`) that includes `index`, `candidateIndex`, `reliability_score`, `no_show_prob`, `season_phase`, `workers_comp`, `compCovered`, `certifications`, `certs`, `worker_id`, etc.
- `onboardingRampDaysRemaining({skill:0.5,hiredDay:60,hiredYearIndex:0}, 'planting', clock)` = 16; the same call with `'morning'` (what the observation passes) = 14 → confirms F-03.

## lat.md references checked

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Evidence log

| Id | Check | Command / read | Result | Class |
|---|---|---|---|---|
| E-01 | Anchor existence + occurrence counts | `rg -c` over all 46 anchors | all resolved, 0 missing | source-verified |
| E-02 | Single registration per labour tool | `bun -e` over `TOOL_REGISTRY` | 1 each | source-verified |
| E-03 | Provider visibility | `bun -e` over `providerVisibleTools()` | 15/15 visible | source-verified |
| E-04 | Schema alias admission | `bun -e` `validateToolArgs` on camel/snake | all accept | source-verified |
| E-05 | Ramp phase mismatch | `bun -e` `onboardingRampDaysRemaining` | 16 vs 14 | source-verified |
| E-06 | Night emergency discard | read `labor-system.ts:495-546` | losses/cost dropped | source-verified |
| E-07 | Bare-hire reliability | read `labor.ts:521-556` | caller value accepted | source-verified |
| E-08 | Night/penalty/NAV arithmetic | read `labor-system.ts`, `payroll-night.ts`, `scoring.ts` | consistent | source-verified |
| E-09 | Committed 365-day baseline | read `docs/reference/scripted-year-baseline.json` | scripted driver, not this persona | committed-artifact |
| E-10 | Runtime dispatcher / 365-day run | not executed (no operator authorization) | — | — |

## Summary

- Anchors checked: 46; missing: 0; unexported (intentional): 2.
- Registered tools checked: 15; duplicates: 0; provider-hidden: 0.
- lat.md references unresolved: 0.
- Runtime-probed claims: 0.
- Overall verdict: **Partially functional** (source-only).

## Post-remediation verification (2026-12-31)

All six findings were implemented and verified with targeted checks. The 2026-12-29 sections above are preserved as the original audit evidence.

### Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts` | 9 pass, 0 fail (F-01 x2, F-02 x2, F-03 x1, F-04 x2, F-05 x2) |
| `timeout 180 bun test tests/unit/tools/enh-hiring-ceiling.test.ts tests/unit/engine/labour-verification-apiary.test.ts` | after updating stale reserve/cooler tests: `enh-hiring-ceiling` 3 pass; `labour-verification-apiary` 25 pass, 2 pre-existing unrelated failures (`every one-off chore...` staged pay, honey grading) |
| `timeout 180 bunx biome check src/farmbench/tools/registry/labor.ts src/farmbench/engine/labour-emergency.ts src/farmbench/engine/labor-system.ts src/farmbench/engine/observe-alerts.ts src/farmbench/tools/tool-codes.ts tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts tests/unit/engine/labour-verification-apiary.test.ts` | 0 errors (6 pre-existing noShadow/noUnusedImports warnings) |
| `timeout 180 bunx lat check` | 300 pre-existing repo errors; none reference the touched sections/symbols or the new test section |

### Files changed

- `src/farmbench/tools/registry/labor.ts` — F-01 reliability ceiling clamp; F-02 delegation to shared settlement + `ALREADY_RESOLVED`; F-04 `set_labour_reserve` schedule response; F-06 `hire_worker` description.
- `src/farmbench/engine/labour-emergency.ts` — new shared authority (`onCallWageCents`, `nightEmergencyNoticeId`, `nightEmergencyScheduleForState`, `settleNightEmergency`).
- `src/farmbench/engine/labor-system.ts` — `resolvePersistedNightEmergencies` uses `settleNightEmergency`.
- `src/farmbench/engine/observe-alerts.ts` — `labourReserveObservation` publishes the schedule, `maxDrawCents` and bond shortfall/coverage.
- `src/farmbench/tools/tool-codes.ts` — registers `ALREADY_RESOLVED`.
- `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tests/unit-tools.md` — reserve/emergency and hiring-surge documentation.
- `tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts` — new regression file (9 tests).
- `tests/unit/engine/labour-verification-apiary.test.ts` — stale reserve/cooler tests updated to the employed-hand and active-event contract; steady-hand helper stamps the seam after the hire ceiling.
