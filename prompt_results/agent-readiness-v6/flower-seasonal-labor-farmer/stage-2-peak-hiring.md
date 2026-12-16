# Stage 2 — Peak hiring

**Verdict: partially functional.** The seeded pool, candidate caps, wage bands and rollback work; the caller chooses which season phase prices the hire.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `hire_worker` (`labor`, M/A/E) with index, seasonPhase, skill, wage, shift, reliability, comp aliases | source-verified |
| Reachable | pass | `externalLaborAllowed`; headcount cap | source-verified |
| Executed | pass | `hireWorker`, `hireMarketPoolSize` (`labour-management.ts:613`), `hiringCostCents` (671), `onboardingHoursFactorForWorker` (`labour-ramp.ts:87`) | source-verified |
| Effective | partial | peak phases raise cost/pool pressure via `isPeakHirePhase` (603), but `seasonPhase` is caller-selectable (SL-3) | source-verified |
| Observable | partial | `seasonPhase` echoed as ignored when it differs from the clock phase, although it was used | source-verified |
| Settled/durable | pass | hiring cost posted once; refusal rolls back; unique worker ids | source-verified |

## Trace

- Tool: `hire_worker` (`registry/labor.ts:314`).
- Engine: `hireWorker`, `seasonalCrewDemand` (105, no caller), `isPeakHirePhase` (603), `hireMarketPoolSize` (613), `hireSurgeMultiplier` (608), `hiringCostCents` (671), `onboardingHoursFactorForWorker` (`labour-ramp.ts:87`), `ONBOARDING_PEAK_PHASES` (27).
- Persisted state: worker row, seam (reliability, no-show, comp, manager), hire stamps.
- Ledger/NAV: hiring cost to expense/cash.
- Symbols: `HIRE_SURGE_MULTIPLIERS`, `HIRE_MARKET_BASE_COST_CENTS`.

## Notes

- SL-3: `seasonPhase = requestedSeasonPhase || clockDerivedSeasonPhase` feeds `hireMarketPoolSize`, `hireSurgeMultiplier` and the wage ask. Passing an off-peak phase during harvest gets the off-peak pool and 1× price; the result then lists `seasonPhase` under ignored args.
- Candidate identity binds when an index is named; without one, caller reliability/no-show are accepted in-band (same defect as SH-1 in prompt 87).
