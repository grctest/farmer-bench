# Body-condition and reserve farmer - readiness audit (v6 re-run)

Persona: a condition watcher whose edge is early warning - scoring body condition, trending it, and keeping feed and water reserves above the mortality line through freezes and shortages.
Prompt: `prompts/scenario-prompts/66-body-condition-reserve-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", herd detail `standard` unless a claim names `realism_v1` cohort/individual detail, horizon 365 days. Runtime was **not re-probed**; every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. Condition scoring, the tracked BCS history and trend, reserve cover days, freeze effects, proportional shortage allocation, condition drift, mortality and forage budget/status are all wired, and cull value now prices condition. The remaining gap is disclosure: the standard herd status does not show the worst hunger/thirst tier or how many heads are affected, so an agent sees days remaining but not the severity distribution.
- Economic result: **not established**. No fixed-seed 365-day run was executed; survival, production and NAV across watched/neglected/frozen/under-fed herds are unmeasured.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Scoring | [stage-2-scoring.md](stage-2-scoring.md) | Functional |
| 3 Reserves | [stage-3-reserves.md](stage-3-reserves.md) | Functional |
| 4 Shortage tiers | [stage-4-shortage-tiers.md](stage-4-shortage-tiers.md) | Partial (tiers not in status) |
| 5 Mortality | [stage-5-mortality.md](stage-5-mortality.md) | Functional |
| 6 Recovery | [stage-6-recovery.md](stage-6-recovery.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 0, Medium 1, Low 2.
Method: [verification.md](verification.md).
