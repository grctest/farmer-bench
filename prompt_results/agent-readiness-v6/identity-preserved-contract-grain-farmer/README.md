# Identity-preserved / malting-barley contract grower - agentic readiness audit

**Overall verdict: Partially functional.** Technical and economic results are reported separately.

- **Technical result:** the specialty/IP contract surface is registered, gated on persisted identity, settled at engine marks, and its delivery deadlines are now part of observations (source-verified). The prior Medium `F25-01` no longer reproduces: `namedDeadlines` now scans signed specialty contracts. No runtime probe was run.
- **Economic result:** **Not verifiable** from source. No fixed-seed 365-day run was executed.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | Canonical standard opening |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated; **no run executed** |
| Runtime | **Not re-probed** - source-only, no dispatcher probe authorization |
| Evidence classes | `source-verified`; `committed-artifact` (prior F25-01 lead); no `runtime-probed` |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-contracting.md](stage-2-contracting.md) | Contracting |
| [stage-3-seed.md](stage-3-seed.md) | Seed and refuge |
| [stage-4-production.md](stage-4-production.md) | Production |
| [stage-5-harvest-identity.md](stage-5-harvest-identity.md) | Harvest and identity |
| [stage-6-settlement.md](stage-6-settlement.md) | Settlement and outlet parity |
| [stage-7-profit.md](stage-7-profit.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings, fixes, regressions |
| [verification.md](verification.md) | Coverage and limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 open (prior F25-01 verified resolved) |
| Low | 0 |

## Blockers

- No runtime evidence: a fixed-seed public-dispatcher probe is needed to upgrade any stage from source-verified.
- Economic viability needs an executed 365-day persona run; the reference baseline is not persona proof.
