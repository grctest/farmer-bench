# Dairy-cull and replacement farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/dairy-cull-replacement-farmer/`
Prompt: `prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), livestock detail defaults to `individual`, horizon 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed; no seed, opening herd or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run).

The buy-cull-replace loop is live: purchases respect species/housing caps, culls pass the shared sale gate and settle at engine prices, and the cull quote is state-derived with caller labels unable to upgrade it. One Medium defect remains: the `DEADSTOCK_NOT_SALEABLE` rejection names `manage_livestock action:depopulate`, which needs an active reportable-disease standstill and does not clear dead individual rows unless the whole herd is destroyed.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

## Documents

| Document | Stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | - |
| [stage-2-cull-signals.md](stage-2-cull-signals.md) | Cull signals | - |
| [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) | Replacement sourcing | F1 |
| [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) | Arrival discipline | - |
| [stage-5-cull-outlets.md](stage-5-cull-outlets.md) | Cull outlets | F2, F3 |
| [stage-6-rate-pressure.md](stage-6-rate-pressure.md) | Rate pressure | F4 |
| [stage-7-profit.md](stage-7-profit.md) | Profit | F1-F4 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Prior-finding status

| Prior id | Claim | Status |
| --- | --- | --- |
| DC-01 | `buyLivestock` accepts caller `lactating:true`/`lactationDay` at the fixed catalog heifer price | **Not reproducible at the current facade**: `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock` strips and echoes caller lactation keys when no dairy herd exists, and prices a persisted-state lactation premium through `src/farmbench/engine/dairy-operations.ts#dairyReplacementValuation` when one does. Residual noted as F1 (Low). |
| DC-02 | `replacementTargetForHerd` had no live caller | **Resolved**: called from `src/farmbench/tools/livestock/registry-livestock-depth.ts` and `src/farmbench/tools/registry/foundation.ts`. Residual advisory-only concern is F4 (Low). |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Source-only audit: runtime behaviour **not re-probed**.
