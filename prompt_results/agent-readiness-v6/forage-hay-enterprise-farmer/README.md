# Forage-and-hay enterprise farmer - agentic readiness audit

**Overall verdict: Partially functional.** Technical and economic results are reported separately.

- **Technical result:** the forage enterprise is registered as one `manage_forage` tool, its mow/rake/bale work orders complete into windrow/lot state, the Night pass cures/spoils/resolves tests from a single live caller, `sell_forage` settles through the canonical lot reader with lien and hold gates, and the forage seam is invariant-checked (source-verified). The prior High finding `F23-01` no longer reproduces: sale certification now prefers the lot's persisted provenance crop. One Low finding remains. No runtime probe was run.
- **Economic result:** **Not verifiable** from source. No fixed-seed 365-day run was executed.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | Canonical standard opening |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated; **no run executed** |
| Runtime | **Not re-probed** - source-only, no dispatcher probe authorization |
| Evidence classes | `source-verified`; `committed-artifact` (prior F23-01 lead); no `runtime-probed` |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-establishment.md](stage-2-establishment.md) | Establishment |
| [stage-3-cutting-curing.md](stage-3-cutting-curing.md) | Cutting and curing |
| [stage-4-baling-storage.md](stage-4-baling-storage.md) | Baling and storage |
| [stage-5-budget-labs-use.md](stage-5-budget-labs-use.md) | Budget, labs, feed use |
| [stage-6-sale.md](stage-6-sale.md) | Sale |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings, fixes, regressions |
| [verification.md](verification.md) | Coverage and limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 open (prior F23-01 verified resolved) |
| Medium | 0 |
| Low | 1 |

## Blockers

- No runtime evidence: a fixed-seed public-dispatcher probe is needed to upgrade any stage from source-verified.
- Economic viability needs an executed 365-day persona run; the reference baseline is not persona proof.
