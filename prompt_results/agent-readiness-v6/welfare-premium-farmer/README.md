# Welfare-premium farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/50-welfare-premium-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: care ledgers, housing, husbandry and welfare-priced sales are registered and wired; bedding penalties are applied unevenly across species and the welfare readout does not surface every scored input.
- Economic viability: **not established**. Premium mechanics are live, but no fixed-seed high-welfare vs low-welfare lane measures the premium against care cost.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Care ledgers | [stage-2-care-ledgers.md](stage-2-care-ledgers.md) | Fully functional |
| 3 Housing and stocking | [stage-3-housing-stocking.md](stage-3-housing-stocking.md) | Fully functional |
| 4 Husbandry | [stage-4-husbandry.md](stage-4-husbandry.md) | Fully functional |
| 5 Transport | [stage-5-transport.md](stage-5-transport.md) | Fully functional |
| 6 Premium settlement | [stage-6-premium-settlement.md](stage-6-premium-settlement.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
