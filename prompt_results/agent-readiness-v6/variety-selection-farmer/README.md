# Variety-selection farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/56-variety-selection-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: ranking, seed ordering, refuge gates, planting, stewardship and soil multipliers are registered and live; the ranking is destination-blind and the field soil multiplier is applied after ranking, so it cannot reorder varieties.
- Economic viability: **not established**. Seed premiums and class effects are real; no fixed-seed lane measures matched vs mismatched varieties.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Ranking | [stage-2-ranking.md](stage-2-ranking.md) | Partially functional |
| 3 Ordering | [stage-3-ordering.md](stage-3-ordering.md) | Fully functional |
| 4 Planting | [stage-4-planting.md](stage-4-planting.md) | Fully functional |
| 5 Stewardship | [stage-5-stewardship.md](stage-5-stewardship.md) | Fully functional |
| 6 Soil interaction | [stage-6-soil-interaction.md](stage-6-soil-interaction.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
