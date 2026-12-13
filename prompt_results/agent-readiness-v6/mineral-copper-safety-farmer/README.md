# Mineral-and-copper-safety farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/mineral-copper-safety-farmer/`
Prompt: `prompts/scenario-prompts/75-mineral-copper-safety-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), livestock detail defaults to `individual`, horizon 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed; no seed, opening herd or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run).

Mineral purchase, dosing, state-derived deficiencies, Night reserve consumption and copper withdrawal are live. One Medium inconsistency remains around capped per-head attribution: the disclosure promises a group withdrawal for the whole dosed flock, but the individual-detail branch applies none to the head above the cap.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

## Documents

| Document | Stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | - |
| [stage-2-balancing.md](stage-2-balancing.md) | Balancing | - |
| [stage-3-deficiency-evidence.md](stage-3-deficiency-evidence.md) | Deficiency evidence | - |
| [stage-4-copper-consequence.md](stage-4-copper-consequence.md) | Copper assessment and consequence | F1 |
| [stage-5-withdrawal-gates.md](stage-5-withdrawal-gates.md) | Withdrawal and sale gates | F1 |
| [stage-6-hazard-interplay.md](stage-6-hazard-interplay.md) | Hazard and condition interplay | - |
| [stage-7-cost-profit-repeatability.md](stage-7-cost-profit-repeatability.md) | Cost, profit, repeatability | F1 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Prior-finding status

| Prior id | Claim | Status |
| --- | --- | --- |
| MN-01 | 100-head attribution cap yields different sale-gate outcomes by detail tier; `applyCopperPoisoning` returns `capped` but the gate has no `attributionCapped` field | **Partially resolved**: the gate now publishes `attributionCapped`/`attributionCapHead` (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`), but the tier-dependent outcome remains and the disclosed group withdrawal is not applied (F1). |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Source-only audit: runtime behaviour **not re-probed**.
