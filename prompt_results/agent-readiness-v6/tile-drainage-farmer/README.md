# Tile-drainage farmer - readiness audit (v6 re-run)

Persona: a wet-field drainer whose edge is trafficability - install tile, set controlled outlets, repair blowouts, keep ditches and waterways open.
Prompt: `prompts/scenario-prompts/63-tile-drainage-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", 365 days. Runtime was **not re-probed**; every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. Tile installation, the soil-water drainage flux, controlled outlets, blocked outlets, storm blowouts, direct repair, waterway sediment and infrastructure assets are all wired to real state. The material defects are economic: tile repairs are capitalized to `structures` so storm damage never hits profit, and caller tile-design fields are accepted but silently discarded.
- Economic result: **not established**. No fixed-seed 365-day run was executed; workable days, yield, maintenance cash and NAV for tiled vs neglected fields are unmeasured.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Installation | [stage-2-installation.md](stage-2-installation.md) | Partially functional |
| 3 Operation | [stage-3-operation.md](stage-3-operation.md) | Functional |
| 4 Failure | [stage-4-failure.md](stage-4-failure.md) | Functional (residual order-binding friction) |
| 5 Infrastructure | [stage-5-infrastructure.md](stage-5-infrastructure.md) | Functional |
| 6 Field payoff | [stage-6-field-payoff.md](stage-6-field-payoff.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 0, Medium 1, Low 8.
Method: [verification.md](verification.md).
