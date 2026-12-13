# Auto feeder (`auto_feeder`) - entity-readiness audit

- Prompt: `prompts/plan-prompt/automation-01-auto-feeder.md`
- Target: `prompt_results/entity-readiness/automation/auto-feeder/`
- Evidence basis: **source-only**. No dispatcher probe, no 365-day run, no live provider.
- Fixed setup recorded for any future probe: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days. Nothing was run.

## Overall verdict

**Partially functional** for technical support. The purchase -> rule binding -> Night execution -> feed draw -> wear/service -> power gate -> observation -> NAV loop is implemented and source-verified end to end. The economic result is **not established**; source arithmetic is marginal-to-negative at the published repair price.

Severity counts: **Critical 0 / High 0 / Medium 5 / Low 7**.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-01-identity-profile.md](stage-01-identity-profile.md) |
| 2 | Purchase and scale gate | Fully functional (schema discoverability defect) | [stage-02-purchase-scale-gate.md](stage-02-purchase-scale-gate.md) |
| 3 | Rule setup and enabling tools | Partially functional | [stage-03-rule-setup-enabling-tools.md](stage-03-rule-setup-enabling-tools.md) |
| 4 | Night execution and advisory trap | Fully functional | [stage-04-night-execution-advisory.md](stage-04-night-execution-advisory.md) |
| 5 | Effect on persisted state | Partially functional | [stage-05-persisted-effect.md](stage-05-persisted-effect.md) |
| 6 | Condition decay and service | Partially functional | [stage-06-condition-decay-service.md](stage-06-condition-decay-service.md) |
| 7 | Power and load | Partially functional | [stage-07-power-and-load.md](stage-07-power-and-load.md) |
| 8 | Interaction with the enterprise | Partially functional | [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | NAV, resale and repeatability | Fully functional (repeatability not runtime-verified) | [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | Not established (economic); technical partial | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Findings

Full register: [findings-and-fixes.md](findings-and-fixes.md).

- **AF-M1 (Medium)** - labour saving is credited and labour upkeep is charged for worn-out or rule-unbound assets.
- **AF-M2 (Medium)** - `service_automation` re-bills the full annual maintenance fee per wear cycle, on top of the annual charge (~4x the advertised upkeep for a nightly feeder).
- **AF-M3 (Medium)** - provider schemas hide `linkedId` (`buy_automation`) and `assetId` (`set_automation`), both read by the handlers; feeder purchase without `linkedId` fails with a bare `VALIDATION_ERROR`.
- **AF-M4 (Medium)** - `report_grid_outage` advertises `extend` and reads `cause`, but the closed validation schema rejects both; `days` is also missing from the provider schema.
- **AF-M5 (Medium)** - `autoFeed` bypasses the feed-safety quarantine/assay gates that the manual livestock feed path enforces.
- **AF-L1..L7 (Low)** - advisory wording/tool, missing last-execution read, silent no-feed/no-head paths, worn-out notice tool mapping, no Night replay marker, dangling rule after resale, engine-level service guard.

## Method

[verification.md](verification.md). Every claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** (none) or **historical** (none used to establish current status).
