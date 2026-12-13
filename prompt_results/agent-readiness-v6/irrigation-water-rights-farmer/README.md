# Irrigation and water-rights farmer - agentic readiness audit

**Overall verdict: Partially functional.** Technical and economic results are reported separately.

- **Technical result:** water rights, wells, irrigation settlement, VRI, fertigation, frost arms, pivot service and winterisation are registered, dispatched, and run by Night, with a bounded water invariant (source-verified). One High defect remains in variable-rate water accounting. No runtime probe was run.
- **Economic result:** **Not verifiable** from source. No fixed-seed 365-day run was executed.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/27-irrigation-water-rights-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | Canonical standard opening |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated; **no run executed** |
| Runtime | **Not re-probed** - source-only, no dispatcher probe authorization |
| Evidence classes | `source-verified`; `committed-artifact` (prior F27-01 lead); no `runtime-probed` |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-rights.md](stage-2-rights.md) | Rights and wells |
| [stage-3-scheduling.md](stage-3-scheduling.md) | Scheduling |
| [stage-4-precision-water.md](stage-4-precision-water.md) | Variable-rate and fertigation |
| [stage-5-frost-winter.md](stage-5-frost-winter.md) | Frost, pivot, winterisation |
| [stage-6-settlement.md](stage-6-settlement.md) | Settlement and sale gates |
| [stage-7-profit.md](stage-7-profit.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings, fixes, regressions |
| [verification.md](verification.md) | Coverage and limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 0 |

Finding: `F27-01` (High) - VRI alters the depth delivered to soil per zone, but the permit and pumping energy are charged on the full ordered depth for the whole field, so low multipliers waste paid water and high multipliers deliver water that was never charged.

## Blockers

- No runtime evidence: a fixed-seed public-dispatcher probe is needed to upgrade any stage from source-verified.
- Economic viability needs an executed 365-day persona run; the reference baseline is not persona proof.
