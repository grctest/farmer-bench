# FarmBench individual-entity audit — flower enterprise budget

Audit target: the single `flower_enterprise_budget` (per-cut bunch net margin and settlement for `cut_flowers` and `sunflower_flowers`). Full rewrite against current source on 2026-11-28; all prior content replaced.

## Verdict

- **Overall**: **Partially functional** — the underlying bunch-revenue, cost and NAV mechanics exist, but the enterprise's bottom line is not integrated, observable or NAV-bearing.
- **Technical support**: partial (see verification.md).
- **Economics**: not established — no fixed-seed dispatcher run.

## Findings

5 open: FBE-01/FBE-02/FBE-03 (High), FBE-04/FBE-05 (Medium). Top: FBE-01 the prompt's "no flower enterprise" premise is stale; FBE-02 no integrated per-cut budget result; FBE-03 margin invisible to the agent. **Now-fixed this re-run: none** — all five re-verified against current source.

## Stage index

| # | Stage | Verdict | Finding |
|---|---|---|---|
| 01 | Identity and discovery of the enterprise result | Not functional for the budget result; the prior 'no enterprise exists' premise is itself stale | FBE-01 (High), FBE-02 (High) |
| 02 | Bunch revenue by grade | Partially functional — outlet pricing is sound, per-cut aggregation is absent | FBE-02 (High) |
| 03 | Seed/plug and fertility costs | Partially functional | FBE-04 (Medium) |
| 04 | Per-cut labour and cutter hire | Partially functional — the mechanic is live but not cut-attributed | FBE-04 (Medium) |
| 05 | Cooler, grading, packaging and cull costs | Partially functional | FBE-04 (Medium), FBE-05 (Medium) |
| 06 | Demand capacity and unsold bunches | Partially functional | FBE-03 (High) |
| 07 | Single posting of cash and receivables | Fully functional | none |
| 08 | NAV and asset treatment | Partially functional | FBE-05 (Medium) |
| 09 | Observation and auditability of the margin | Not functional | FBE-03 (High) |
| 10 | Failure modes and recovery | Partially functional | FBE-04, FBE-05 (open) |
| 11 | Profit, invariants and repeatability | Not verifiable at runtime; budget not functional | FBE-02, FBE-03 (open) |
| — | findings-and-fixes.md | detail + exact fixes + regressions | all |
| — | verification.md | audit posture and scope | — |

All material claims are **source-verified** against direct reads of current source and `lat.md/`. No runtime probe, source/test/config/`lat.md/` modification.
