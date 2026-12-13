# Egg collector (`egg_collector`) - entity-readiness audit

- Prompt: `prompts/plan-prompt/automation-07-egg-collector.md`
- Target: `prompt_results/entity-readiness/automation/egg-collector/`
- Evidence basis: **source-only**. No dispatcher probe, no 365-day run, no live provider.
- Fixed setup recorded for any future probe: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days. Nothing was run.

## Overall verdict

**Partially functional.** The collector is purchasable, scale-gated, bindable and creates a real persisted egg lot from accrued flock production, valued through the shared catalog constant. Its contaminated-lot path is a dead end: the lot is quarantined, but the disposal gate cannot see the contamination stamp, and the suggested enabling tool cannot clear it. Economic viability is **not established**.

Severity counts: **Critical 0 / High 0 / Medium 5 / Low 6**.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-01-identity-profile.md](stage-01-identity-profile.md) |
| 2 | Purchase and scale gate | Fully functional (schema defect) | [stage-02-purchase-scale-gate.md](stage-02-purchase-scale-gate.md) |
| 3 | Rule setup and enabling tools | Partially functional | [stage-03-rule-setup-enabling-tools.md](stage-03-rule-setup-enabling-tools.md) |
| 4 | Night execution and advisory trap | Fully functional | [stage-04-night-execution-advisory.md](stage-04-night-execution-advisory.md) |
| 5 | Effect on persisted state | Partially functional | [stage-05-persisted-effect.md](stage-05-persisted-effect.md) |
| 6 | Condition decay and service | Partially functional | [stage-06-condition-decay-service.md](stage-06-condition-decay-service.md) |
| 7 | Power and load | Partially functional | [stage-07-power-and-load.md](stage-07-power-and-load.md) |
| 8 | Interaction with the enterprise | Partially functional | [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | NAV, resale and repeatability | Fully functional (repeatability unprobed) | [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | Not established (economic) | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Findings

Full register: [findings-and-fixes.md](findings-and-fixes.md).

- **EG-M1 (Medium)** - a contaminated egg lot is quarantined but has no lawful cure: `eggLotContaminationShare` reads `eggContaminationPct`, which the collector never stamps, so `dispose_contaminated_eggs` refuses; the quarantine block suggests `sample_lot`, a specialty identity tool that cannot clear it.
- **EG-M2 (Medium)** - provider schemas hide `linkedId`/`assetId`; `assetId` is essential to disambiguate the shared `overnight_work_continuation` rule kind.
- **EG-M3 (Medium)** - `service_automation` re-bills the full 200,000 annual fee per wear cycle.
- **EG-M4 (Medium)** - labour saving credited and labour upkeep charged for worn or rule-unbound assets.
- **EG-M5 (Medium)** - `report_grid_outage` advertises `extend` and reads `cause`, both rejected by the closed validation schema.
- **EG-L1..L6 (Low)** - advisory wording, missing last-execution read, worn-out notice mapping, dangling rule after resale, engine service guard, silent no-layer path.

## Method

[verification.md](verification.md). Every material claim is **source-verified** unless explicitly marked otherwise.
