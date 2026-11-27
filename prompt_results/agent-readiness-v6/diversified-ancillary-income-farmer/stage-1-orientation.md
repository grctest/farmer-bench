# Stage 1 — Orientation

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, and `get_profit_levers`: disclose offerings, sites/digesters, policy prerequisites, capital, and decommission liabilities before investment.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` order 136 (`*`), `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | status reads are registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | no-arg reads admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | no required args |
| Handler | `get_enterprise_status` invoke in `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | returns `diversified`, `apiary`, `energyEconomics`, `decommissionLiabilityCents`, `offerings` |
| Engine mutation | none (read-only) | — |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` | diversified records validated |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts` | `settle_power_export` named as enabling tool |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun` | obligations and NAV readouts available |

## Positive path

`get_enterprise_status` publishes `ENERGY_TECHNOLOGIES` with `paybackYears`/`navDeltaCentsPerAcre`, `decommissionLiabilityCents` from `diversifiedDecommissionLiabilityCents`, and the published `AGRITOURISM_OFFERINGS`. Insurance and obligations reads expose the policy prerequisite for large events and the payable wall.

## Negative / guard path

Empty extended state yields zeroed collections and no offerings side effects. `get_profit_levers` is read-only. No capital commitment occurs in orientation.

## Findings

No stage-specific finding.
