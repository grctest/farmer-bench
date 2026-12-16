# Ration-FCR farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/49-ration-fcr-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: ration scoring, TMR mixing, feeding, water, growth and minerals are registered and consumed by the herd tick; feed-hazard recognition covers only two SKUs and the feed handler is a private tool-layer function rather than an engine owner.
- Economic viability: **not established**. Feed cost versus gain is real, but no fixed-seed FCR lane measures it.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Mix design | [stage-2-mix-design.md](stage-2-mix-design.md) | Fully functional |
| 3 Weather adjustment | [stage-3-weather-adjustment.md](stage-3-weather-adjustment.md) | Fully functional |
| 4 Delivery discipline | [stage-4-delivery-discipline.md](stage-4-delivery-discipline.md) | Fully functional |
| 5 Growth | [stage-5-growth.md](stage-5-growth.md) | Fully functional |
| 6 Hazards | [stage-6-hazards.md](stage-6-hazards.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
