# Stage 7 — Outcome and repeatability

Stage verdict: Not verifiable from source — mixed-domain invariants, plan variance, and NAV are traceable, but no fixed-seed pivot season or second pivot was run.

## Scope

Verify plan variance, mixed-domain invariants, cash/NAV, and a second pivot/equivalent season path through day 365; a changed plan record is not proof that the new enterprise ran or that the year is profitable.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | stage 1–6 entries; no outcome-only tool | source-verified |
| Provider schema / fallback / aliases | n/a | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (known codes, idempotency, bankruptcy, horizon) | source-verified |
| Handler | pivot handlers mutate real state; `recordFarmPlan amend:true` re-baselines variance | source-verified |
| Engine mutation | `src/farmbench/engine/active-domains.ts#activeDomains`, `#assertDomainCapabilities`; `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Scheduler / Night caller | canonical fixed system set; new domains advance in existing slots | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState`, `#assertLandEnterpriseState` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` | source-verified |

## Positive path (source-traceable only)

Domains activate additively and deactivate on removal; the fixed `CANONICAL_SYSTEM_ORDER` remains unchanged; `scoreFarmRun` reports both NAV bases on the same ruleset.

## Negative / guard path

`assertDomainCapabilities` fails when an enabled domain lacks its state; invariants fail closed after each mutation; bankruptcy and horizon guards stop further mutation.

## Unresolved checks

- No fixed-seed 365-day pivot season, no second pivot, and no terminal-state/harness-fault probe.
- Persona profitability after switch costs unmeasured; published reference is not this strategy.

## Source citations

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`

## Findings

No new source defect. Economic result: not verifiable; technical result: partial.
