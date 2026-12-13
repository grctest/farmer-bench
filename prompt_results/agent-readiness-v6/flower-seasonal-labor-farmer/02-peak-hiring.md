# Stage 2 - Peak hiring

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Hiring is a registered, priced action | source-verified | `src/farmbench/tools/registry/labor.ts#laborToolEntries` (`hire_worker`); `src/farmbench/engine/labour-management.ts#hireWorker` | Posts a hiring cost and creates a worker |
| Seasonal demand is modelled | source-verified | `src/farmbench/engine/labour-management.ts#seasonalCrewDemand` | Demand readout by phase |
| Peak phases charge more | source-verified | `#isPeakHirePhase`, `#hireSurgeMultiplier`, `#ONBOARDING_PEAK_PHASES` | Planting/harvest/calving peaks |
| Candidate pool is bounded and seeded | source-verified | `#hireMarketPoolSize` (12-16 off peak, 6-9 crunch) | Depth varies reproducibly |
| Worst hands cost most | source-verified | `#hiringCostCents` (desperation premium below 0.85 reliability) | Priced |
| New hires ramp | source-verified | `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker`, `#onboardingRampDays` (14 days, +2 in peak, 1.25x hours) | Real capacity drag |
| Skill floor for field work | source-verified | `src/farmbench/engine/labour-ramp.ts#FIELD_WORK_MIN_SKILL` (0.5) | Ramp ends at 0.8 |
| Rejection is non-destructive | source-verified | `hireWorker` returns a code without partial state | Rollback on refusal |

## Trace

- Public tool/action + schema: `hire_worker` (role, count), `get_hire_market`.
- Registration/availability: labor; cash-gated.
- Handler: `hireWorker` -> worker seam.
- Engine mutation: cash debit, worker record, payroll obligation.
- Scheduler/Night: crew slots rise; onboarding factor applied in dispatch.
- Persisted state/invariants: worker roster; foundation invariants.
- Observation/alert: hire market and crew hint.
- Ledger/NAV: hiring cost posts once.
- Repeatability: second hire works; pool shrinks.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified); the flower cutting peak is covered by the generic harvest peak, not a flower-specific demand curve.
