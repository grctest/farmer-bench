# Stage 2 — Peak hiring (flower seasonal-labor)

**Stage verdict:** Fully functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `hire_worker` with `get_hire_market`; trace `seasonalCrewDemand`, `isPeakHirePhase`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `hiringCostCents`, `onboardingHoursFactorForWorker`; verify candidate identity, peak premiums, skill bands, and rejection rollback.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries:307` (`hire_worker`, `get_hire_market`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `name`/`role` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Candidate identity validated. |
| Handler | `src/farmbench/engine/labour-management.ts#hireWorker:22` | source-verified | Hires from catalog-backed market. |
| Engine mutation | `src/farmbench/engine/labour-management.ts#seasonalCrewDemand:105`, `#isPeakHirePhase:609`, `#hireMarketPoolSize:619`, `#hireSurgeMultiplier:614`, `#hiringCostCents:677`; `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker:86`, `#ONBOARDING_PEAK_PHASES:26` | source-verified | Peak premium, pool depth, onboarding hours live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Ramp advances nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Worker ids unique. |
| Observation | `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection:2194` | source-verified | Ramp/pay alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Hiring cost posts cash. |

## Positive path

Peak hiring is complete: `hireWorker:22` draws from a catalog-backed market with candidate identity, `seasonalCrewDemand:105` and `isPeakHirePhase:609` gate peak demand, `hireMarketPoolSize:619`/`hireSurgeMultiplier:614` price scarcity, `hiringCostCents:677` posts the hiring cost, and `onboardingHoursFactorForWorker:86` with `ONBOARDING_PEAK_PHASES:26` ramps new hires. Rejection rollback is handled by the dispatcher before state mutation.

## Negative / guard path

Out-of-phase or over-budget hires are rejected with specific validation codes; reads are non-destructive. The limitation is downstream, not in hiring itself: hired cutters cannot be bound to a flower cut (Stage 3).

## Findings

- No stage-unique source-verified finding; this is the one fully functional labor stage.
