# Vertebrate-pest farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/62-vertebrate-pest-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: profiles, scouting, controls, installation, efficacy and complaint paths are registered and live; however, paying for a scouting observation is what activates seeded wildlife damage, and the driving pressure stays hidden.
- Economic viability: **not established**. Control cost versus avoided damage is priced, but no fixed-seed lane measures it.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Scouting | [stage-2-scouting.md](stage-2-scouting.md) | Partially functional |
| 3 Controls | [stage-3-controls.md](stage-3-controls.md) | Fully functional |
| 4 Installation | [stage-4-installation.md](stage-4-installation.md) | Fully functional |
| 5 Efficacy | [stage-5-efficacy.md](stage-5-efficacy.md) | Fully functional |
| 6 Alerts and standing | [stage-6-alerts-standing.md](stage-6-alerts-standing.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
