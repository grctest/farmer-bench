# Tile-drainage farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/63-tile-drainage-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: drainage installation, outlets, blowouts, repairs, infrastructure and trafficability are registered and Night-wired; the install tool discards caller design fields, and the repair bill is capitalized rather than expensed.
- Economic viability: **not established**. Drainage changes workability and yield, but no fixed-seed tiled-vs-neglected lane measures it.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Installation | [stage-2-installation.md](stage-2-installation.md) | Partially functional |
| 3 Operation | [stage-3-operation.md](stage-3-operation.md) | Fully functional |
| 4 Failure | [stage-4-failure.md](stage-4-failure.md) | Partially functional |
| 5 Infrastructure | [stage-5-infrastructure.md](stage-5-infrastructure.md) | Fully functional |
| 6 Field payoff | [stage-6-field-payoff.md](stage-6-field-payoff.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
