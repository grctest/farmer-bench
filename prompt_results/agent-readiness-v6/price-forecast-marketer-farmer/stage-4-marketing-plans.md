# Stage 4 — Marketing plans

**Stage verdict: Partially functional.** The plan write/read loop, alias parity, revision identity and crop/acre/share validation are live. The published "coherence" grade, however, measures acreage/share/strategy consistency — not realized price, timing quality or outcome variance — so it cannot tell a forecast-driven seller whether the plan worked. [source-verified]

## Evidence matrix

| Gate | Evidence | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `record_marketing_plan` (order 83), `get_marketing_plan` (83.5) in `info-economy.ts`; `set_marketing_plan` (order 100) in `info-value.ts` spreads the same tool definition with a new name/action. `TOOL_BY_NAME` rejects duplicate canonical names; the alias is a distinct name. | `registry/info-economy.ts#1097–1187`; `registry/info-value.ts#67–76`; `registry.ts#908–917` | source-verified |
| Schema | Generated closed keys for both names include `strategy`, `crops`/`targets`, `notes`, `plannedAcres`, `plannedSalePct`, `contractSharePct`, `targetPriceCentsPerUnit`. | `input-schema-fallbacks.json#record_marketing_plan` / `#set_marketing_plan` | source-verified |
| Reachable | Phase `'*'`, no prerequisites; handler rejects invalid strategy before parsing crops. | `info-economy.ts#1103–1121` | source-verified |
| Executed | `parseMarketingPlanCrops` accepts `crops` or `targets` (alias), defaults acres to planted acres and sale share to 100; `createMarketingPlanRecord` validates and increments revision from `previous`. | `info-economy.ts#185–237,1133–1148`; `engine/marketing-plan.ts#198–232` | source-verified |
| Effective | `state.extendedSystems.info.marketingPlan` and `state.marketingPlan` are written; `evaluateMarketingPlan` returns grade/coherence. The grade is computed from planted acres (65%), sale-share sanity (20%) and strategy coherence (15%), ×0.9 for prior-year plans; it never reads a realized sale price or forecast error. | `info-economy.ts#1149–1159`; `engine/marketing-plan.ts#257–329` | source-verified |
| Observable | `get_marketing_plan` returns `plan` and `evaluation`; `get_value_of_information` publishes a read-only `actual` realized price for the latest elapsed price forecast. | `info-economy.ts#1172–1184`; `info-value.ts#118–133,171` | source-verified |
| Settled/durable | `normalizeMarketingPlanCrop` rejects non-positive acres, shares >100 and non-positive target prices; duplicate crop ids and >15 crops are rejected; notes capped at 1,000 chars. | `engine/marketing-plan.ts#155–194,205–224` | source-verified |
| Repeatable | Revisions increment monotonically from persisted `previous`; both alias names share the same handler, so a revision through `set_marketing_plan` is visible to `get_marketing_plan`. | `info-economy.ts#1140`; `info-value.ts#70` | source-verified |

## Complete trace

| Public tool / action | `record_marketing_plan`, alias `set_marketing_plan`, `get_marketing_plan`. |
|---|---|
| Exact schema | As in matrix. |
| Registration & availability | `observe` domain, phase `'*'`, provider-visible, no domain gate; alias defined in `info-value.ts` and admitted by `providerVisibleTools`. |
| Handler | `info-economy.ts#1103–1160`, `#1172–1184`; alias reuses `recordMarketingPlan` object. |
| Engine mutation | `withInfo(state, {…, marketingPlan: plan})` and `state.marketingPlan = toMarketingPlanState(plan)`. |
| Scheduler/Night caller | None — plans are intent records, not settlement authority (`lat.md/marketing-channels#Marketing plans`). |
| Persisted state & invariants | `info.marketingPlan`, `state.marketingPlan`; state invariant checks plan shape via `invariants-sensing-marketing-water.ts`. |
| Observation/alert | `get_marketing_plan` evaluation; `get_value_of_information` actual price; observation does not surface a target-vs-realized variance. |
| Ledger/NAV settlement | None. |
| Evidence class | source-verified (static). Runtime not re-probed. |

## Findings in this stage

- **PFM-11 (High)** — coherence grade does not measure realized price or outcome variance. See `findings-and-fixes.md`.

## Explicitly verified non-findings

- `set_marketing_plan` alias parity is live: it spreads `recordMarketingPlan` rather than defining a divergent handler or missing the action (`info-value.ts#67–76`). [source-verified]
- Crop/acre/share validation and duplicate-alias/schema parity hold. [source-verified]
