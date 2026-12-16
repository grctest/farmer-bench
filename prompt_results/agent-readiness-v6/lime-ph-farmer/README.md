# Lime-and-pH farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/58-lime-ph-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: testing, recommendation, lime work orders, VRA per-zone planning, sufficiency and staleness reads are registered and live; the three-season staleness rule is unreachable, lime stock is not reserved at booking, and recommendations do not require a completed test.
- Economic viability: **not established**. pH correction changes yield, but no fixed-seed lane measures lime spend against sufficiency gain.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Testing | [stage-2-testing.md](stage-2-testing.md) | Fully functional |
| 3 Recommendation | [stage-3-recommendation.md](stage-3-recommendation.md) | Partially functional |
| 4 Application | [stage-4-application.md](stage-4-application.md) | Partially functional |
| 5 Sufficiency | [stage-5-sufficiency.md](stage-5-sufficiency.md) | Fully functional |
| 6 Cost control | [stage-6-cost-control.md](stage-6-cost-control.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
