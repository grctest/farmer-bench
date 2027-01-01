# Stage 4 — Marketing plans

Goal: record a marketing plan, confirm the alias, revisions, crop/acre/share validation, and whether the coherence grade measures anything realized.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `record_marketing_plan` (order 83), `get_marketing_plan` (83.5) and an advertised synonym `set_marketing_plan` (order 100 in `info-value.ts`). The synonym is a distinct registry name whose definition is `{...recordMarketingPlan, name:'set_marketing_plan', action:'set_marketing_plan'}` — identical handler, phase and schema. No duplicate names in `TOOL_REGISTRY`. `source-verified`. |
| Reachable | pass | all `domain:'observe'`, `phase:'*'`, no prerequisites; callable on an empty/ex post-harvest farm. `source-verified`. |
| Executed | pass (source path) | handler validates strategy/crops, calls `createMarketingPlanRecord`, stores the plan in both `info.marketingPlan` and `state.marketingPlan`, returns the plan and `evaluateMarketingPlan`. `assertMarketingPlan` runs on every commit. `source-verified`. |
| Effective | pass (intent only) | plan persists and is graded for coherence; it is **not settlement authority**: target prices, acres and shares never constrain or price a sale. `source-verified`. |
| Observable / recoverable | pass | `get_marketing_plan` returns `{plan, evaluation}` or `null`; validation errors report `{field, reason}`; `set_marketing_plan` returns the same shape as `record_marketing_plan`. `source-verified`. |
| Settled / durable | pass | plan survives ticks/phase/year boundaries in `state.marketingPlan` + `extendedSystems.infoNetwork.marketingPlan`; coherence is penalised 0.9 for a prior-year plan. `source-verified`. |
| Repeatable / economical | pass | free to record; it affects no cash. `source-verified`. |

## Trace

### `record_marketing_plan` / `set_marketing_plan`

| Field | Detail |
|---|---|
| Schema | Generated closed mutation schema: `strategy`, `notes`, `crops|targets`; each crop object accepts `cropId|crop|crop_id`, `plannedAcres|planned_acres|acres`, `plannedSalePct|planned_sale_pct|plannedSharePct|planned_share_pct`, `contractSharePct|contract_share_pct`, `targetPriceCentsPerUnit|target_price_cents`. `phase:'*'`. `set_marketing_plan` inherits the identical schema. |
| Handler | `info-economy.ts#infoEconomyToolEntries` (order 83) for `record_marketing_plan`; `info-value.ts#infoValueToolEntries` (order 100) declares `set_marketing_plan` from the same tool object. |
| Validation | strategy must be `spot|forward|hta|basis|mixed` (default `mixed`); crops/targets must be a non-empty array; `createMarketingPlanRecord` enforces 1..`MARKETING_PLAN_MAX_CROPS` (15) unique crops, notes truncated to `MARKETING_PLAN_NOTES_LIMIT` (1,000), `normalizeMarketingPlanCrop` rejects empty cropId, non-positive/non-finite planned acres, shares >100 or negative, non-positive/non-finite target price, duplicate crops. |
| Revision | `revision = (previous?.revision ?? 0) + 1`; `recordedAt` is the current clock. Only the latest plan is retained — **no revision history array**; the monotonically increasing `revision` is the only trace of prior revisions. `source-verified`. |
| Evaluation | `evaluateMarketingPlan(state, plan)` in `marketing-plan.ts`: planted acres per crop (from `field.cropStand`); per-crop `acreageMatchPct = round(max(0, 1 - |planned - planted| / max(planned, planted, 1)) * 100)`; `coherenceScore = round(avgAcreageMatch*0.65 + saleShareSanity*0.20 + (strategyMismatch ? 40 : 100)*0.15)`; prior-year ×0.9; grade coherent ≥80, partial ≥55, stale ≥30, else contradictory. `strategyMismatch` = (forward & avg contract share <40) or (spot & avg contract share >40). |
| What it does NOT measure | realized price, realized timeline, sales outcome, forecast accuracy, profit, or variance. The grade is structural coherence only. `source-verified`. |
| Engine mutation | writes `infoNetwork.marketingPlan` and `state.marketingPlan`. |
| Invariants | `assertMarketingPlan` (`invariants-sensing-marketing-water.ts`): bounded targets (≤30), note length, valid strategy/status, valid dates, non-negative shares ≤100, unique cropIds, non-negative target price. |
| Observation | `get_marketing_plan` is the primary read; the plan's presence is visible in the Farm Office/market desk projections. No alerts or deadlines depend on the plan. |
| Ledger / NAV | none. |
| Evidence | `source-verified`. |

### `get_marketing_plan`

| Field | Detail |
|---|---|
| Schema | Generated read schema, `phase:'*'`. |
| Handler | `info-economy.ts` (order 83.5) → `{plan: info.marketingPlan ?? null, evaluation: evaluateMarketingPlan(state, info.marketingPlan ?? null)}`. |
| Evidence | `source-verified`. |

## Gaps / notes

- No realized-outcome feed: a plan that claims "forward 100% at a high target" is scored only for **acreage match + share sanity + strategy coherence**, never for whether the sale hit the target or beat the market. (Consistent with the lat.md statement "Plans are intent records, not settlement authority".)
- Revision history (previous revisions) is not stored; only the latest plan keeps a monotonic `revision`. If the persona wants to audit its own plan evolution it must record plans in memory.
- The two advertised names (`record_marketing_plan` and `set_marketing_plan`) are intentional synonyms; a schema-driven agent will see both and may call either. No divergence found.

## Evidence matrix summary

| Sub-check | Result | Class |
|---|---|---|
| `record_marketing_plan` and `set_marketing_plan` alias parity | yes (identical tool object) | source-verified |
| Crop / acre / share validation | yes | source-verified |
| Revision identity | monotonic `revision`, latest only (no history) | source-verified |
| Duplicate alias registration | none (names unique) | source-verified |
| Coherence grade measures realized outcome | **no** — structural only | source-verified |
| Caller-authored economics reach settlement | no | source-verified |
| Runtime behaviour | not re-probed | — |

## Post-remediation status (2026-12-31)

PFM-14 is implemented and verified: marketing plans keep the last 10 revisions (`MARKETING_PLAN_HISTORY_LIMIT`), exposed through `get_marketing_plan` as `history` newest-last. See `tests/unit/price-forecast-marketer-farmer-v6.test.ts`.

