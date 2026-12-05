# 44 §3.4 Marketing plans — record/set alias, evaluation basis

Stage verdict: **Partially functional** (source-verified; runtime not re-probed). Plans are honest intent records with a coherence grade; the grade does not measure price or outcome variance (by design, lat-confirmed — the defect is only if read as a profit signal).

## Evidence matrix

| Tool/schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `record_marketing_plan` strategy, crops[{cropId, plannedAcres, plannedSalePct, contractSharePct, targetPriceCentsPerUnit?}], notes≤1000 | order 83, observe `*` (`info-economy.ts:981-1036`); via `createMarketingPlanRecord` | strategy closed set spot/forward/hta/basis/mixed (default mixed, `VALIDATION_ERROR` otherwise :989-1005); crop parse via `parseMarketingPlanCrops`; engine validates: ≥1 crop, ≤15 (`MARKETING_PLAN_MAX_CROPS`), unique cropIds, acres>0, pcts 0..100, targetPrice>0 (marketing-plan.ts:126-203) | stores plan in info seam **and** `state.marketingPlan` (`toMarketingPlanState`, :1026-1029); revision = previous+1 monotonic (:197) | none (intent record) | `infoNetwork.marketingPlan` + top-level mirror | returns `{plan, evaluation}` | **none** — plans are not settlement authority (lat marketing-channels:51) | `marketing-plan.ts#createMarketingPlanRecord:169`, `#normalizeMarketingPlanCrop:126` | source-verified | Pass as record; Effective as economics: none (by design) |
| `set_marketing_plan` (alias) | order 100 (`info-value.ts:66-75`) spreads the **same** `recordMarketingPlan` ToolDefinition object (`implementedTool('record_marketing_plan')` :41) with renamed name/action | identical handler — parity is structural (same invoke function) | identical | identical | identical | identical (+ alias name) | identical | `info-value.ts#set_marketing_plan:70` | source-verified | Pass functionally; **Exposed: Partial** — two registry entries for one capability (same pattern flagged Low in 43) |
| `get_marketing_plan` | order 83.5 `*` (:1042-1062) | returns stored plan + fresh evaluation | none | n/a | reads info seam | `{plan, evaluation}` | none | `info-economy.ts#get_marketing_plan:1048` | source-verified | Pass |

## Evaluation basis (source-verified)

`evaluateMarketingPlan(state, plan)` (marketing-plan.ts:228-300):

- acreage match (65% weight): per-crop `1 − |planned−planted|/max(planned, planted, 1)` from *current* field stands;
- sale-share sanity (20%): 100 if average plannedSalePct ∈ (0,100], else 0 — note `normalizeMarketingPlanCrop` already rejects >100 and <0 per crop, and 0 passes engine validation but scores sanity 0 here;
- strategy coherence (15%): forward requires avg contractShare ≥40, spot requires ≤40 (strict >40 mismatches — 40 exactly is coherent for both);
- prior-year plan ×0.9; grades coherent ≥80 / partial ≥55 / stale ≥30 / contradictory below.

**What it does not measure:** realized sale price, target-price attainment (`targetPriceCentsPerUnit` is stored but never compared to any market price in evaluation), sale-share vs actual sold quantity, or variance of outcomes. Caller-authored economics are confined to the record itself — they cannot move cash because nothing consumes the plan at settlement (grep: consumers are the plan tools + observation). F44-5 (Medium) is therefore about *misreading risk*: tool description says "graded against planted acres" (honest), but an agent persona optimising the grade gains nothing toward profit — the plan is a dead-end intent record for the forecast-timing edge.

Revision identity: single current plan retained (previous replaced, revision counter monotonic) — history of superseded plans is not retained. Low observability note.
