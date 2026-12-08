# Stage 8 — Harvest timing: right, too early, too late

**Stage question:** Is the Sep 20–Oct 20 window enforced, is 16–22% field moisture estimated and consumed with a 15–16% ideal and 15% safe target, is shatter/frost/rain priced, and can the agent see a drydown forecast before booking the combine?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `harvest_field`, `get_field_status`, `get_storage_status` |
| Reachable | PASS | source-verified | harvest order within window |
| Executed | PASS (source) | source-verified | completion computes moisture, shatter, grade |
| Effective | PASS | source-verified | moisture dock, shatter pounds and frost move value/quantity |
| Observable & recoverable | PARTIAL | source-verified | window and shatter alert published; no drydown projection |
| Settled & durable | PASS | source-verified | moisture and grade persist on the lot |
| Repeatable & economical | PARTIAL | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Harvest window Sep 20–Oct 20 | `catalog/data/crops/dry_bean.json` (`harvest.window`) | source-verified | PASS |
| Grain moisture profile 16–22 / 15–16 / 15 | `catalog/data/grain-handling.json` (dry_bean row) | source-verified | PASS |
| Field moisture estimate consumed | `engine/harvest-moisture.ts:30`, `:300`; `crop-completion-harvest.ts:579` | source-verified | PASS |
| Moisture discount helper | `engine/harvest.ts:300` (`moistureDiscountCents`) | source-verified | PASS |
| Dry-bean dock rows at settlement | `engine/crop-quality.ts:2190-2230`; `market-sale-paths.ts:661-670` | source-verified | PASS |
| Pod shatter past Oct 20 | `engine/crop-quality.ts:2095-2115` (`dryBeanPodShatterLb`); `observe-alerts.ts:1346-1360` | source-verified | PASS |
| 22% severe gate | `engine/crop-quality.ts:2195`, `:2286-2295`; `market-sale-paths.ts:502-505` | source-verified | PASS |
| Drydown forecast in field status | `engine/observability.ts:840-870`; `observe-views.ts:816-855` | source-verified | **GAP** |

## Trace

`harvest_field` → work-order handler (window check) → `applyCropWorkOrderCompletion` → `estimateFieldHarvestMoisturePct` + `moistureCoupledHarvestLossPct` → `dryBeanPodShatterLb` → `harvestQualityOverlay` (Sclerotinia grade, over-N moisture) → `harvestToInventory` (integer pounds, moisture, grade, splits/FM) → wet-holding clock stamp (`drying.ts:1240-1300`) → observation → sale settlement dock → inventory/NAV → invariants.

## Source-verified specifics

- A wet lot leaves the field with a wet-holding clock (48 h minimum for dry bean) and can rot at Night (`crop-completion-harvest.ts:1491-1505`).
- Above 22% the refusal matrix pays zero at every outlet (`crop-quality.ts:2286-2295`).
- Splits above 10% or foreign material above 6% also refuse (`crop-quality.ts:2233-2235`, `:2297-2305`).

## Gaps

- No field-level drydown projection in `get_field_status` (the `get_field_harvest_outlook` tool does publish one per field, `tools/registry/quotes.ts:1076-1135`; the status row does not include it). The agent can see the forecast before booking, but only via the second tool (Low, DB-06 - regraded from Medium in the enhancement pass).
