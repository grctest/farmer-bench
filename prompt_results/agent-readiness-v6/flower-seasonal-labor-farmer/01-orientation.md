# Stage 1 — Orientation (before the bloom peak)

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active
domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: not re-probed.

Stage verdict: **fully functional (read-only discovery)**. Every read is registered, phase
`'*'`, read-only and derives from persisted state or the seeded catalog; no hidden state is
required to see candidate depth, wage asks, current crew, skill, exposure and the next
enabling tool. One readout drift is recorded (SL-13) and one published helper is dead
(SL-11).

## Evidence matrix

| Tool | Slot / domain | Registration & availability | Handler | State read | Ledger/NAV | Evidence |
|---|---|---|---|---|---|---|
| `get_hire_market` | order 47.2 · `labor` · phase `'*'` · read-only | `src/farmbench/tools/registry/labor.ts#laborToolEntries` (hand-written closed schema: `seasonPhase`,`season_phase`,`index`,`dry_run`) | same entry; seeded `hireMarketPoolSize` / `hireMarketCandidate` / `hiringCostCents` | none (seeded draw + clock) | none | source-verified |
| `get_org_chart` | `delegation` group, phase `'*'` | `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | org-tree projection | `state.labour`, `state.workerSeams` | none | source-verified |
| `get_worker_exposure` | order 49.85 · `labor` · `'*'` · read-only | `laborToolEntries`; no `available` predicate (works on a solo farm) | `ppeStatus`, `workerStrainExposure`, `crewPoolStatus`, `workWindowLabourStatus` | `extendedSystems.labourCompliance`, `labour`, `weather` | none | source-verified |
| `get_worker_performance` | order 49.54 · `labor` · `'*'` · read-only | `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | `workerPerformanceReport` | `workerSeams`, `taskAssignments` | none | source-verified |
| `get_action_capacity` | order 30 · `scheduler` · `'*'` · read-only | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | `capacityResourcesForState` → `phaseCapacity` → `resolveOverheadReserveHours` | `labour`, `machinery`, `workerSeams` (`hoursWorkedToday`), duties, chores | none | source-verified |
| `get_observation` | order 0 · `observe` · `'*'` · read-only | `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `src/farmbench/engine/observe.ts#buildObservation` | builds `readyness.crew` via `crewPayRampProjection` + `crewReadiness`, `capacity`, `crewHint`, `flowerEnterprise`, `alerts` | all persisted seams | NAV snapshot only | source-verified |

## Trace notes

- `get_hire_market` exposes `isPeak` (`isPeakHirePhase`), `surgeMultiplier` (`hireSurgeMultiplier`),
  `weekIndex`, `poolSize` (`hireMarketPoolSize`), and per-candidate `skill`, `reliabilityScore`,
  `wageAskCents`, `hiringCostCents`. `seasonPhase` is **clock-derived** (`onboardingPhaseForDay`)
  and a caller-supplied value is echoed in `ignoredArgs`, so the read cannot reshape the pool.
- Candidate identity is the weekly pool index (`hireMarketCandidate(seed, seasonPhase, weekIndex, slot)`);
  the slot is clamped into the pool in `hire_worker` (`Math.max(0, Math.min(poolSize - 1, index))`).
- `get_worker_exposure` returns `ppe` (`ppeStatus`: `eligibleWorkers`, `factor`, allocated lines),
  `exposure.heatFactor`/`strainRate` (`workerStrainExposure`), `capacity.crewHours`,
  `reserveHours`, `schedulableCrewHours`, `crewPool` and `recordedOnlyContractorBookings`.
  `crewHours` sums `shiftHours` of employed hands and is **not** scaled by
  `onboardingHoursFactorForWorker`; the onboarding discount appears only in the scheduler's
  `capacityResourcesForState` `effectiveCrewHoursFactor`.
- `get_observation` publishes `crewHint` from `crewStrategyHint` (points at `hire_worker`) and
  `required → crewPayRampProjection`: `payAccruedCents`, `withheldPayCents`,
  `payrollOverdueDays`, `assessedPenaltyCents`, `rampDaysRemaining`.
- **SL-13 (Medium)**: `crewPayRampProjection` calls
  `onboardingRampDaysRemaining(worker, state.clock.phase, state.clock)`
  (`src/farmbench/engine/observe-alerts.ts:5473`) with the phase code `M/A/E/N`, not
  `onboardingPhaseForDay(day)`. `ONBOARDING_PEAK_PHASES` never contains `M/A/E/N`, so the
  observation always reports the 14-day ramp, while the scheduler capacity applies the
  16-day peak ramp during days 240–300.
- **SL-11 (Medium)**: `seasonalCrewDemand` (`src/farmbench/engine/labour-management.ts:106`)
  has **no production caller** — only `src/farmbench/public/engine.ts`,
  `src/farmbench/public/engine-operations.ts` and the API manifest. The only "seasonal demand"
  that reaches hiring is `hireSurgeMultiplier` keyed on `onboardingPhaseForDay` day windows.
- Deadlines/alerts: `namedDeadlines` publishes `labour_filing:*` (naming
  `file_labour_compliance`), `payroll:*` (naming `pay_payroll`) and a safety-inspection
  deadline. No observation surfaces a short cutting crew or a flower cut-window countdown.

## Verdict

- Exposed: pass — one registration per tool, correct domain/phase, provider-visible.
- Reachable: pass — all reads are phase `'*'` and need no prerequisite.
- Effective/Observable: pass with the SL-13 readout drift; no actionable cut-crew signal (SL-12).
- Runtime: **not re-probed**.
