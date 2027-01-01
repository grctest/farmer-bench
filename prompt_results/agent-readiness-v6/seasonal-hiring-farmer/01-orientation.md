# Stage 1 — Orientation (observability before hiring)

**Goal:** use `get_hire_market`, `get_observation`, `get_worker_performance`, `get_action_capacity` and `get_upcoming_obligations` to discover pool depth, candidate skill/reliability/wage asks, crew slots, fatigue, morale, payroll due state and enabling tools — with no hidden status tool needed before a hiring decision.

**Stage status: Fully functional (source-verified)** for every pre-hire fact except the reserve emergency schedule ([F-04](findings-and-fixes.md), Medium), which is an emergency-stage gap rather than a hiring blocker. No runtime probe was run.

## Public surface

| Item | Value |
|---|---|
| Tool / action | `get_hire_market` (action `get_hire_market`), `get_observation` (`get`), `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations` (`get_obligations`) |
| Domain / phase | `labor/*` read-only; `observe/*`; `scheduler/capacity` `*`; `finance/get_obligations` `*` |
| Registration | one entry each in `TOOL_REGISTRY`/`providerVisibleTools` (verified by introspection) |
| Schema | hand-written for `get_hire_market` and `get_upcoming_obligations`; generated closed fallback for the rest; both camelCase and snake_case aliases validate |
| Handlers | `labor.ts#laborToolEntries` (hire market at order 47.2), `observe.ts` (`get_observation`), `labor-performance.ts#laborPerformanceToolEntries`, `scheduler.ts#schedulerToolEntries`, `finance.ts#financeToolEntries` |

## End-to-end trace

| Fact the hiring agent needs | Public readout | Exact symbol | Class |
|---|---|---|---|
| Weekly pool depth + surge | `get_hire_market.data.poolSize`, `isPeak`, `surgeMultiplier`, `hiringBaseCents`, `weekIndex`, `seasonPhase` | `hireMarketPoolSize` (`engine/labour-management.ts:628`), `get_hire_market` (`tools/registry/labor.ts:883`) | source-verified |
| Candidate skill / reliability / wage ask | `candidates[].{index, skill, reliabilityScore, wageAskCents, hiringCostCents}` | `hireMarketCandidate` (`labour-management.ts:726`), `hiringCostCents` (`:686`) | source-verified |
| Seeded market is clock-derived (no caller phase spoof) | `seasonPhase = onboardingPhaseForDay(clock.day)`; a requested `seasonPhase` is discarded and echoed in `ignoredArgs` | `onboardingPhaseForDay` (`task-assignments.ts:174`), `get_hire_market` (`labor.ts:900-915`) | source-verified |
| Crew slots / schedulable crew | `get_action_capacity.data.{crew, effectiveCrew, schedulableCrew, bindableCrew, crewHours, availableCrewHours, schedulableBindableCrew}` | `scheduler.ts:194` invoke; `capacityResourcesForState` (`capacity.ts:350`) | source-verified |
| Onboarding drag on capacity | `crewHours` is scaled by average `1/onboardingHoursFactorForWorker` in `capacityResourcesForState`; `overheadReserveHours` / `crewSlotsAfterReserves` comparable | `capacity.ts:363-405`, `phaseCapacity` (`capacity.ts:470`) | source-verified |
| Fatigue, morale, resignation risk, ramp days | `get_observation.readiness.crew[]` includes `fatigue`, `morale`, `resignationRisk`, `performance` (`workerPerformanceReport`), `rampDaysRemaining`, `withheldPayCents`, `payrollOverdueDays` (via `crewPayRampProjection`) | `observe.ts#buildObservation` (`5509`), `observe-alerts.ts#crewPayRampProjection` (`5445`), `worker-performance.ts#workerPerformanceReport` (`368`) | source-verified |
| Per-hand performance / reliability / quality | `get_worker_performance.data.{performance: {score, tier, moraleBand, resignationRisk, tasksCompleted, coachingCount, warningCount, reworkCount, incidentCount, reliabilityScore}, delegationQuality, reviewWithheldCents, ...}` | `labor-performance.ts:112` | source-verified |
| Payroll due state | `get_upcoming_obligations.items[]` carries `payroll-deadline` (due day, amount) or `payroll-now` once overdue; plus `deadlines[]` | `upcomingObligationItems` (`finance/obligations-night.ts:66-125`) | source-verified |
| Payroll overdue / assessed penalty | `get_observation.v6.labourComplianceView.{payrollOverdueDays, assessedPenaltyCents, lastPenaltyNight}` exposed via `labourComplianceObservation` (`observe-alerts.ts:5482`) | source-verified |
| Crew / hire guidance + enabling tools | `crewHint` from `crewStrategyHint`; notices carry `enablingTool`; `get_hire_market.data.crewHint` | `labour-management.ts:154`, `observe.ts:6041` | source-verified |
| Emergency reserve state | `get_observation.v6.labourReserveView.{onCallHead, bondCents, lastDraw, configured, enablingTool}` | `labourReserveObservation` (`observe-alerts.ts:5550`) | source-verified |
| Emergency schedule (kinds/hours/wage) | **not exposed before a call** — see F-04 | — | source-verified (gap) |

## Gaps found in this stage

- F-04 (Medium): `labourReserveView` publishes the bond and headcount but not the emergency kind list, per-kind hours or the on-call wage that sets the draw cost. A hiring-stage agent sizing an on-call bond must guess.
- F-03 (Medium): the ramp readout differs between hire response (16 days in a peak window) and observation (14) because `crewPayRampProjection` passes `state.clock.phase` instead of `onboardingPhaseForDay`. See stage 3.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Pool depth + each candidate's skill/reliability/wage exposed | pass | source-verified |
| Candidate index ↔ hire index use the same seed/phase/week derivation | pass | source-verified |
| Crew slots after reserve visible | pass | source-verified |
| Fatigue/morale/resignation risk visible per hand | pass | source-verified |
| Payroll due date + overdue/penalty visible | pass | source-verified |
| Enabling tools surfaced (crewHint / notices) | pass | source-verified |
| Emergency schedule visible before a call | fail (F-04) | source-verified |
| All facts available without a hidden status tool | pass (except reserve schedule) | source-verified |
| Runtime probe | not run | — |

## Post-remediation status (2026-12-31)

F-04 is implemented and verified. `get_observation.v6.labourReserveView` and the `set_labour_reserve` response now publish `emergencySchedule` (`kind`, `hours`, `wageCentsPerHour`, `drawCents`, `uncoveredLoss`) plus `maxDrawCents`, `bondShortfallCents` and `bondCoversMaxDraw`, so the emergency schedule is visible before a call. The pre-remediation fail row above is historical; current check: pass.
