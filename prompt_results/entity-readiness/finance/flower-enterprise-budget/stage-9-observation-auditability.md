# Stage 9 - Observation and auditability of the margin

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Budget tool | `get_flower_enterprise_budget` returns per-crop budget or aggregate observation | `tools/registry/diversification.ts:561-596` | source-verified |
| Budget fields | revenue, labour, cooler, cost, margin, cutCount, bunches, cull, cull share, demand, settled, headroom | `engine/flower-enterprise.ts:151-166` | source-verified |
| Observation fields | byCrop, totals, cull share, demand, settled, headroom, enabling tools | `flower-enterprise.ts:168-178`, `:652-698` | source-verified |
| Observation view | included when any flower crop has a budget | `engine/observe.ts:3231-3238`; `observe-views.ts:3648` | source-verified |
| Per-cut breakdown | only a `cutCount`; no per-cut revenue/cost | `flower-enterprise.ts:159`, `:639` | source-verified |
| Cost detail | no seed/fert/hire/packaging lines | `flower-enterprise.ts:154-158` | source-verified |
| Cull share | on-hand inventory only | `flower-enterprise.ts:598-605` | source-verified |

## Trace

The agent can see revenue, labour, cooler, margin, cull share and demand headroom in both the tool and the observation. But the margin is not auditable: the cost breakdown omits the major cost lines, the cull share does not include settled culls, and there is no per-cut line even though the enterprise is defined per cut. The agent cannot reconcile the reported margin to its ledger.

## Verdict

**Partially functional.** Margin is visible but not decomposable or reconciled (finding FBE-06).
