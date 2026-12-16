# Seedbed-plant-population farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: population guides, planting work orders, seedbed/downforce factors, crusting/frost losses, stand valuation and replant advice are registered and live; thin-stand alerts need a caller target, plate/meter problems are warnings only, and zoned planting trusts a caller `seedSkuId`.
- Economic viability: **not established**. Establishment factors are real, but no fixed-seed lane compares tuned versus default planting.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Populations | [stage-2-populations.md](stage-2-populations.md) | Partially functional |
| 3 Seedbed and downforce | [stage-3-seedbed-downforce.md](stage-3-seedbed-downforce.md) | Partially functional |
| 4 Planting settlement | [stage-4-planting-settlement.md](stage-4-planting-settlement.md) | Partially functional |
| 5 Early threats | [stage-5-early-threats.md](stage-5-early-threats.md) | Fully functional |
| 6 Stand value | [stage-6-stand-value.md](stage-6-stand-value.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
