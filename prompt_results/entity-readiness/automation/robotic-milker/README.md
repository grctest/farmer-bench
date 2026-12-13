# Robotic milker (`robotic_milker`) - entity-readiness audit

- Prompt: `prompts/plan-prompt/automation-02-robotic-milker.md`
- Target: `prompt_results/entity-readiness/automation/robotic-milker/`
- Evidence basis: **source-only**. No dispatcher probe, no 365-day run, no live provider.
- Fixed setup recorded for any future probe: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days. Nothing was run.

## Overall verdict

**Partially functional** for technical support. The `set_milking` rule is a real member of `AUTOMATION_RULE_KINDS` in current source (the prompt's stage-3 text is stale), the milker is purchasable and scale-gated, and the Night effect persists herd stamps consumed by the milk-yield and mastitis formulas. The effect is stamp-only by design and the automation does not mint a milk lot; cash-out stays behind the gated `collect` path. Economic viability is **not established** and source arithmetic is strongly negative at the published repair price.

Severity counts: **Critical 0 / High 0 / Medium 5 / Low 7**.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-01-identity-profile.md](stage-01-identity-profile.md) |
| 2 | Purchase and scale gate | Fully functional (schema defect) | [stage-02-purchase-scale-gate.md](stage-02-purchase-scale-gate.md) |
| 3 | Rule setup and enabling tools | Fully functional (RM-01 resolved) | [stage-03-rule-setup-enabling-tools.md](stage-03-rule-setup-enabling-tools.md) |
| 4 | Night execution and advisory trap | Fully functional | [stage-04-night-execution-advisory.md](stage-04-night-execution-advisory.md) |
| 5 | Effect on persisted state | Partially functional (stamp-only, honest) | [stage-05-persisted-effect.md](stage-05-persisted-effect.md) |
| 6 | Condition decay and service | Partially functional | [stage-06-condition-decay-service.md](stage-06-condition-decay-service.md) |
| 7 | Power and load | Partially functional | [stage-07-power-and-load.md](stage-07-power-and-load.md) |
| 8 | Interaction with the enterprise | Partially functional | [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | NAV, resale and repeatability | Fully functional (repeatability unprobed) | [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | Not established (economic) | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Findings

Full register: [findings-and-fixes.md](findings-and-fixes.md).

- **RM-M1 (Medium)** - the milker stamps dry/zero-head herds and always returns a new state, so `applied` is true and condition wears even when no milking is possible.
- **RM-M2 (Medium)** - `service_automation` re-bills the full 900,000 annual fee per wear cycle, on top of the annual charge.
- **RM-M3 (Medium)** - labour saving credited and labour upkeep charged for worn or rule-unbound assets.
- **RM-M4 (Medium)** - provider schemas hide `linkedId` (`buy_automation`) and `assetId` (`set_automation`).
- **RM-M5 (Medium)** - `report_grid_outage` advertises `extend` and reads `cause`, both rejected by the closed validation schema.
- **RM-L1..L7 (Low)** - unlinked milker scope, collect-gate vs Night-gate mismatch, advisory wording, worn-out notice mapping, dangling rule after resale, engine service guard, missing last-execution read.

## Method

[verification.md](verification.md). Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** (none) or **historical** (none used for current status).
