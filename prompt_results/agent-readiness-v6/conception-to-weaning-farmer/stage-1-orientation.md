# Stage 1 — Orientation

**Verdict: fully functional.** Species, condition, health, breeding status, gestation progress, calving forecast and neonatal state are readable.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_herd_status`, `get_observation`, `manage_livestock action=inspect`, `growth_curve`, `reserves` | source-verified |
| Reachable | pass | livestock domain tools gate on ownership; read-only inspect needs a herd | source-verified |
| Executed | pass | herd status reads `breeding.daysBred`, `BREEDING_WINDOWS`, `bodyConditionScore`/`bcsTrend`, reserves | source-verified |
| Effective | pass | calving due day/year published with `forecastOnly` (`observe-views.ts:4125-4137`, `foundation.ts:710-719`) | source-verified |
| Observable | pass | due/risk alerts name enabling tools (`observe-alerts.ts`) | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_herd_status`, `get_observation`, `manage_livestock inspect`, `growth_curve`, `reserves`.
- Engine read: `advanceHerdGestation`/`BREEDING_WINDOWS` for due reads, `bodyConditionScore`, `bcsTrend` (`livestock-depth.ts`), `weightAtAgeKg` (`livestock-growth.ts`), `herdSufficiency` (`livestock-tick-helpers.ts`), `dailyMortality` (`livestock-reserves.ts`).
- Persisted state: herd head, breeding, lactation, colostrum stamps, health, condition.
- Observation: calving alert within 14 days (`observe-alerts.ts:1908-1912`).
- Ledger/NAV: none.

## Notes

Cohort/individual paging is bounded; sale and withdrawal blocks are surfaced by the sale gate reads rather than hidden by paging.
