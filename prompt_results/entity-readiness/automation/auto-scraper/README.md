# Auto scraper (`auto_scraper`) - entity-readiness audit

- Prompt: `prompts/plan-prompt/automation-03-auto-scraper.md`
- Target: `prompt_results/entity-readiness/automation/auto-scraper/`
- Evidence basis: **source-only**. No dispatcher probe, no 365-day run, no live provider.
- Fixed setup recorded for any future probe: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days. Nothing was run.

## Overall verdict

**Partially functional.** The asset is purchasable, scale-gated, rule-bindable and executes a persisted Night mutation, but the mutation is a 40% destruction of the herd manure pool with no destination or hygiene offset, and it directly reduces the storage fill authority. Economic viability is **not established**; the modeled effect is a loss.

Severity counts: **Critical 0 / High 1 / Medium 4 / Low 6**.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-01-identity-profile.md](stage-01-identity-profile.md) |
| 2 | Purchase and scale gate | Fully functional (schema defect) | [stage-02-purchase-scale-gate.md](stage-02-purchase-scale-gate.md) |
| 3 | Rule setup and enabling tools | Partially functional | [stage-03-rule-setup-enabling-tools.md](stage-03-rule-setup-enabling-tools.md) |
| 4 | Night execution and advisory trap | Fully functional | [stage-04-night-execution-advisory.md](stage-04-night-execution-advisory.md) |
| 5 | Effect on persisted state | Partially functional (High: manure destruction) | [stage-05-persisted-effect.md](stage-05-persisted-effect.md) |
| 6 | Condition decay and service | Partially functional | [stage-06-condition-decay-service.md](stage-06-condition-decay-service.md) |
| 7 | Power and load | Partially functional | [stage-07-power-and-load.md](stage-07-power-and-load.md) |
| 8 | Interaction with the enterprise | Partially functional | [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | NAV, resale and repeatability | Fully functional (repeatability unprobed) | [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | Not established (economic) | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Findings

Full register: [findings-and-fixes.md](findings-and-fixes.md).

- **AS-H1 (High)** - the scraper's only effect multiplies herd manure by 0.6, destroying 40% of a pool that feeds manure storage and field nutrients, with no storage transfer or hygiene benefit.
- **AS-M1 (Medium)** - `service_automation` re-bills the full 240,000 annual fee per wear cycle, on top of the annual charge.
- **AS-M2 (Medium)** - labour saving credited and labour upkeep charged for worn or rule-unbound assets.
- **AS-M3 (Medium)** - provider schemas hide `linkedId` (`buy_automation`) and `assetId` (`set_automation`), the latter needed to disambiguate the shared `overnight_work_continuation` rule kind.
- **AS-M4 (Medium)** - `report_grid_outage` advertises `extend` and reads `cause`, both rejected by the closed validation schema.
- **AS-L1..L6 (Low)** - advisory wording, missing last-execution read, worn-out notice mapping, dangling rule after resale, engine service guard, unlinked scraper scope.

## Method

[verification.md](verification.md). Claims are **source-verified** unless explicitly marked otherwise; no runtime probe exists.
