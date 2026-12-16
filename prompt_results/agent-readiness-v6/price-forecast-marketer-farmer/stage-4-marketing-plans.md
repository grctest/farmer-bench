# Stage 4 - Marketing plans (record, alias, read)

Verdict: **Partially functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `record_marketing_plan` (order 84, `info-economy.ts`), `set_marketing_plan` (order 100, `info-value.ts`, same `recordMarketingPlan` handler) and `get_marketing_plan` (order 83.5). Alias parity confirmed: both names share one handler via `implementedTool('record_marketing_plan')`. |
| Reachable | pass | No prerequisite; requires at least one crop and at most `MARKETING_PLAN_MAX_CROPS = 15`. |
| Executed | pass | `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord` validates strategy, normalizes crops, rejects duplicate crop ids and increments a monotonic `revision`. |
| Effective | **partial** | `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan` grades only planted-acre match (65%), sale-share sanity (20%) and a forward/spot contract-share heuristic (15%). It never reads market prices or realized sale outcomes, so the coherence grade cannot measure price timing. |
| Observable / recoverable | pass | `get_marketing_plan` returns plan plus evaluation; a stale prior-year plan is discounted by 10%. |
| Settled / durable | pass | One bounded plan is persisted in `state.info.marketingPlan` and mirrored to `state.marketingPlan`. |
| Repeatable / economical | partial | Revisions work, but the plan does not bind any sale, so it cannot be shown to change profit. |

## Trace

- Public tool/action: `record_marketing_plan` / `set_marketing_plan` `{strategy, crops:[{cropId, plannedAcres, plannedSalePct, contractSharePct, targetPriceCentsPerUnit?}], notes?}`; `get_marketing_plan`.
- Registration/availability: `infoEconomyToolEntries` and `infoValueToolEntries`; no phase lock.
- Handler: shared `recordMarketingPlan`.
- Engine: `createMarketingPlanRecord`, `evaluateMarketingPlan`.
- Night caller: none.
- Persisted state: `state.info.marketingPlan` (one record) + `state.marketingPlan`.
- Observation/alert: `get_marketing_plan` readout only.
- Ledger/NAV: none.
- Exact symbols: `createMarketingPlanRecord`, `evaluateMarketingPlan`, `MARKETING_PLAN_MAX_CROPS`, `MARKETING_PLAN_NOTES_LIMIT`.

## Notes

The `targetPriceCentsPerUnit` field is validated (`must be finite and positive`) and stored, but no consumer compares it to a market quote. This is the "actual evaluation basis" gap the prompt warns about: the grade is a plan-coherence score, not a marketing outcome. Reported as PFM-10 (Medium).
