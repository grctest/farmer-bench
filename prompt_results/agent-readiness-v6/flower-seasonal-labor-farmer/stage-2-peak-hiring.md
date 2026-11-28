# Stage 2 — Peak hiring — flower seasonal-labor farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `hire_worker` | `tools/registry/labor.ts#laborToolEntries`, `engine/labour-management.ts#hireWorker` | single registration | source-verified |
| Effective | peak demand | `seasonalCrewDemand`, `isPeakHirePhase`, `hireSurgeMultiplier`, `hireMarketPoolSize` | peak premiums and candidate depth live | source-verified |
| Effective | hiring cost / ramp | `hiringCostCents`, `engine/labour-ramp.ts#onboardingHoursFactorForWorker`, `ONBOARDING_PEAK_PHASES` | one-time hire charge and onboarding hours | source-verified |
| Reachable | rejection rollback | `hireWorker` guards | invalid candidate rejected without partial roster | source-verified |

## Trace

- **Exposed / reachable:** peak hiring is available from the hire market.
- **Executed / effective:** peak premiums, skill bands and onboarding hours are live.
- **Settled / repeatable:** no runtime replay.

## Gaps

- None specific to hiring; no flower-cut binding until stage 3.

## Verdict rationale

Peak hiring is source-complete; "functional" is qualified as source-only.
