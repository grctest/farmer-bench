# Milk-component and SCC farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/milk-component-scc-farmer/`
Prompt: `prompts/scenario-prompts/71-milk-component-scc-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), livestock detail defaults to `individual` (`#resolveLivestockDetail`), horizon 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed; no seed, opening herd or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run).

Component pricing, SCC pricing, cold-chain ticks and the shared outlet gate are live and source-coherent. The remaining gaps: the collect and sale temperature authorities are not actually identical (per-herd at collect vs head-weighted average at sale), and bulk-tank capacity is a soft gate enforced only at collect with an off-by-one.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Documents

| Document | Stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | - |
| [stage-2-lactation.md](stage-2-lactation.md) | Lactation | - |
| [stage-3-components.md](stage-3-components.md) | Components | - |
| [stage-4-scc.md](stage-4-scc.md) | SCC | - |
| [stage-5-cold-chain.md](stage-5-cold-chain.md) | Cold chain | F1, F2 |
| [stage-6-sale.md](stage-6-sale.md) | Sale | F1, F3 |
| [stage-7-profit.md](stage-7-profit.md) | Profit | F1, F3 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Prior-finding status

| Prior id | Claim | Status |
| --- | --- | --- |
| MC-01 | Sale path clamps tank temperature with `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)`, making the `TEMPERATURE` block unreachable; `headWeightedTankTempC` has no live caller | **Not reproducible**: no clamp exists in the sale path; `headWeightedTankTempC` is live through `bulkTankObservation` (`registry-livestock-sales.ts`, `observe-views.ts`, `observe.ts`). |
| MC-02 | Collection ignores worker skill | **Resolved**: `skillFactor: workerSkillFactor(state, boundMilker)` at `src/farmbench/tools/livestock/registry-livestock.ts`, clamped 0.5..1.25 in `src/farmbench/engine/dairy-operations.ts#milkComponentPricing`. |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Source-only audit: runtime behaviour **not re-probed**.
