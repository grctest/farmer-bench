# Vertebrate-pest farmer - readiness audit (v6 re-run)

Persona: a wildlife-damage manager whose edge is exclusion - scouting deer, geese, crows, voles and rabbits, installing matched controls, watching efficacy decay and re-installing before stage-weighted damage compounds.
Prompt: `prompts/scenario-prompts/62-vertebrate-pest-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", 365 days. Runtime was **not re-probed**; every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. Profiles, controls, the isolated `wildlife` RNG stream, scouting, installation, efficacy decay, damage suppression, alerts and neighbour complaints are all registered and wired. The outstanding defect is disclosure: a paid scouting visit (or an advisory install) activates the hidden-pressure damage model, and after the 30-day sighting grows stale the agent sees neither the per-species pressure driving the loss nor an alert.
- Economic result: **not established**. No fixed-seed 365-day run was executed; protected-vs-unprotected yield, control cost and complaint standing would need one.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (disclosure gap noted) |
| 2 Scouting | [stage-2-scouting.md](stage-2-scouting.md) | Partially functional |
| 3 Controls | [stage-3-controls.md](stage-3-controls.md) | Functional |
| 4 Installation | [stage-4-installation.md](stage-4-installation.md) | Functional |
| 5 Efficacy | [stage-5-efficacy.md](stage-5-efficacy.md) | Functional (hidden driver) |
| 6 Alerts and standing | [stage-6-alerts-standing.md](stage-6-alerts-standing.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 0, Medium 1, Low 5.
Method: [verification.md](verification.md).
