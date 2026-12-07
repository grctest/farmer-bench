# Stage 4 — Marketing plans

Goal: `record_marketing_plan`, its `set_marketing_plan` alias and `get_marketing_plan`;
verify revisions, crop/acre/share validation, duplicate aliases and the actual evaluation
basis.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `record_marketing_plan` (`src/farmbench/tools/registry/info-economy.ts:1060`), `set_marketing_plan` (`src/farmbench/tools/registry/info-value.ts:70`), `get_marketing_plan` (`info-economy.ts:1121`) |
| Reachable | Pass | phase `*`; no cash cost |
| Executed | Pass (source) | handler builds a validated record and stores it in the info extension (`info-economy.ts:1090-1113`) |
| Effective | Partial | evaluation scores acreage match / sale-share sanity / strategy coherence only |
| Observable | Pass | `evaluateMarketingPlan` returned on write and read (`info-economy.ts:1112,1134`) |
| Settled/durable | Pass (source) | persisted in `info.marketingPlan` and projected to `state.marketingPlan` |
| Repeatable | Pass | monotonic revision from the previous record (`marketing-plan.ts:225`) |

## Trace

- **Tool/schema:** strategy + `crops`/`targets[]` with `cropId`, `plannedAcres`,
  `plannedSalePct`, `contractSharePct`, `targetPriceCentsPerUnit`, plus `notes`.
- **Registration:** `record_marketing_plan` order 83; `set_marketing_plan` order 100
  reuses the same tool object from `infoEconomyToolEntries` (`info-value.ts:30-42,76-84`).
- **Handler:** `recordMarketingPlan` closure.
- **Engine mutation:** `withInfo(state, { ...info, marketingPlan: plan })`.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** one plan per state; revision increments by one.
- **Observation/alert:** `get_marketing_plan` returns plan + evaluation.
- **Ledger/NAV:** none.
- **Source symbols:** `createMarketingPlanRecord`, `evaluateMarketingPlan`,
  `normalizeMarketingPlanCrop`.
- **Evidence class:** source-verified.

## Notes

- `normalizeMarketingPlanCrop` rejects empty crop id, non-positive acres, percentages
  over 100 and non-positive target price (`marketing-plan.ts:154-193`); up to 15 unique
  crops and a 1,000-character note cap are enforced.
- The two names share one handler, so alias parity holds by construction; there is no
  duplicate registry entry for the same name.
- The grade is coincidence of intent, not outcome: `evaluateMarketingPlan` reads planted
  acres and the plan's own percentages, never market price or actual sales
  (`marketing-plan.ts:256-328`). Recorded as PFM-04 (Low) so an agent does not treat a
  "coherent" grade as evidence of a profitable plan.

Verdict for this stage: **fully functional (source)** as an intent record; not a
settlement authority. Runtime: not re-probed.
