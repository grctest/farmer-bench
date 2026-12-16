# Stage 6 — Recovery

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do reserve rebuilding, winter top-up, `manage_forage action=budget|status`, cover-day alerts and condition rebound after intervention work?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_forage` actions `budget`/`status` (`src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`), `manage_livestock` feed/water |
| Engine | `src/farmbench/engine/forage.ts#setForageBudget`, `#forageCoverDays`, `#forageAlerts`, `#advanceForageNight`; `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve` |
| Night | `advanceForageNight` runs in the shared Night domain passes (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`); winter top-ups cover only the ration remaining after pasture and existing reserves, and only consumed stored-feed value is charged |
| Persisted state | forage budget/plan, reserves, pasture biomass
| Observation/alert | forage cover-day alerts; reserve alerts
| Ledger/NAV | consumed feed value posts; unconsumed top-ups stay in reserve
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertForageState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
Condition rebound is modelled by `conditionDrift`'s positive base once shortfall terms clear; it is a daily rate, not an instant heal.
