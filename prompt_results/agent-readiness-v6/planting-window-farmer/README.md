# Planting-window farmer - agentic readiness audit

**Overall verdict: Partially functional.** Technical and economic results are reported separately.

- **Technical result:** planting timing curves, soil-temperature gates, frost gates, crusting/replant advice, stand phenology and insurance settlement are registered, dispatched and consumed by live production paths (source-verified). Both prior findings (`V28-01` High, `V28-02` Medium) no longer reproduce. One Low item remains. No runtime probe was run.
- **Economic result:** **Not verifiable** from source. No fixed-seed 365-day run was executed.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/28-planting-window-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | Canonical standard opening |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated; **no run executed** |
| Runtime | **Not re-probed** - source-only, no dispatcher probe authorization |
| Evidence classes | `source-verified`; `committed-artifact` (prior V28-01/V28-02 leads); no `runtime-probed` |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-window-planning.md](stage-2-window-planning.md) | Window planning |
| [stage-3-planting-execution.md](stage-3-planting-execution.md) | Planting execution |
| [stage-4-damage-replant.md](stage-4-damage-replant.md) | Damage and replant |
| [stage-5-coverage-protection.md](stage-5-coverage-protection.md) | Coverage protection |
| [stage-6-heat-flowering.md](stage-6-heat-flowering.md) | Heat at flowering |
| [stage-7-profit.md](stage-7-profit.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings, fixes, regressions |
| [verification.md](verification.md) | Coverage and limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 open (prior V28-01 verified resolved) |
| Medium | 0 open (prior V28-02 verified resolved) |
| Low | 1 |

Finding: `F28-A` (Low) - `get_replant_advice` validates planting day and rain from the persisted stand but still lets a caller `crop` argument override the stand's crop id in the advisory.

## Blockers

- No runtime evidence: a fixed-seed public-dispatcher probe is needed to upgrade any stage from source-verified.
- Economic viability needs an executed 365-day persona run; the reference baseline is not persona proof.
