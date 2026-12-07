# Stage 2 — Peak hiring

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `hire_worker` with `get_hire_market`; trace `seasonalCrewDemand`, `isPeakHirePhase`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `hiringCostCents`, `onboardingHoursFactorForWorker`; candidate identity, peak premiums, skill bands and rejection rollback.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `hire_worker` in `src/farmbench/tools/registry/labor.ts#laborToolEntries` (line 308) | source-verified |
| Reachable | Yes | market pool from `hireMarketPoolSize` (`src/farmbench/engine/labour-management.ts:619`) | source-verified |
| Executed | Yes | `hireWorker` (`labour-management.ts:22`) | source-verified |
| Effective | Yes | peak phase and surge change demand and cost (`seasonalCrewDemand` 105, `isPeakHirePhase` 609, `hireSurgeMultiplier` 614, `hiringCostCents` 677) | source-verified |
| Observable/recoverable | Yes | rejection returns a code and does not mutate payroll on failure | source-verified |
| Settled/durable | Yes | onboarding ramp persists (`onboardingHoursFactorForWorker`, `src/farmbench/engine/labour-ramp.ts:87`; `ONBOARDING_PEAK_PHASES`, line 26) | source-verified |
| Repeatable/economical | Yes | cost scales with peak and skill band | source-verified |

## Stage trace

- Tool/schema: `hire_worker`; `get_hire_market` for the pool.
- Registration/availability: `laborToolEntries` → `TOOL_REGISTRY`.
- Handler: `hireWorker`.
- Engine mutation: worker record, payroll liability, hiring cost posting.
- Scheduler/Night: hired hands enter `capacityResourcesForState` slots.
- Persisted state/invariants: worker seam; payroll invariants.
- Observation/alert: market pool and wage asks.
- Ledger/NAV: hiring cost via the ledger; employee obligations in NAV.

## Notes

These helpers are generic across enterprises, not flower-specific, but they are live and state-derived. No caller-forged wage is trusted; the market pool and surge come from state.

**Result: functional.**
