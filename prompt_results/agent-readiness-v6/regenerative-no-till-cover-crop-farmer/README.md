# Regenerative no-till / cover-crop farmer - agentic readiness audit

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately.

- **Technical result:** the no-till policy, cover-crop, amendment, nutrient and rotation paths are registered, dispatched, consumed by live agronomy callers and validated by invariants (source-verified). Two Medium defects remain. No runtime probe was run, so no dispatcher path is claimed to succeed end-to-end.
- **Economic result:** **Not verifiable** from source alone. No fixed-seed 365-day run was executed; persona profitability is not claimed.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | Canonical standard opening |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated; **no run executed** |
| Runtime | **Not re-probed** - source-only, no dispatcher probe authorization |
| Evidence classes | `source-verified`; `committed-artifact` (prior finding ids as leads only); no `runtime-probed` |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-policy-plan.md](stage-2-policy-plan.md) | Tillage policy and crop plan |
| [stage-3-inputs-planting.md](stage-3-inputs-planting.md) | Inputs, planting, amendments |
| [stage-4-tending.md](stage-4-tending.md) | Scouting, spraying, fertilising, irrigation |
| [stage-5-termination.md](stage-5-termination.md) | Cover termination and N credit |
| [stage-6-harvest-sale.md](stage-6-harvest-sale.md) | Harvest, storage, sale |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regressions |
| [verification.md](verification.md) | Coverage, evidence classes, limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 0 |

Findings: `F22-A` (plan-vs-ledger variance counts only field-attributed harvest repair postings) and `F22-B` (companion termination banks full N credit after grazing removed the biomass).

## Blockers

- No runtime evidence: a fixed-seed public-dispatcher probe is required to upgrade any stage to runtime-probed.
- Economic viability needs an executed 365-day persona run; the reference baseline is not persona proof.
