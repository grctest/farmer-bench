# Generator auto-transfer (`generator_auto_transfer`) - entity-readiness audit

- Prompt: `prompts/plan-prompt/automation-08-generator-auto-transfer.md`
- Target: `prompt_results/entity-readiness/automation/generator-auto-transfer/`
- Evidence basis: **source-only**. No dispatcher probe, no 365-day run, no live provider.
- Fixed setup recorded for any future probe: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days. Nothing was run.

## Overall verdict

**Partially functional.** The purchase installs real backup capacity and fuel, the outage seam carries load and burns fuel, the reserve alert and status reads are live, and the Night effect is honestly notice-only. The `security` rule kind is shared with the yard camera and `assetId` is hidden, so an unbound rule is ambiguous whenever both assets exist. Economic viability is **not established**.

Severity counts: **Critical 0 / High 0 / Medium 5 / Low 6**.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-01-identity-profile.md](stage-01-identity-profile.md) |
| 2 | Purchase and scale gate | Fully functional (schema defect) | [stage-02-purchase-scale-gate.md](stage-02-purchase-scale-gate.md) |
| 3 | Rule setup and enabling tools | Partially functional | [stage-03-rule-setup-enabling-tools.md](stage-03-rule-setup-enabling-tools.md) |
| 4 | Night execution and advisory trap | Fully functional | [stage-04-night-execution-advisory.md](stage-04-night-execution-advisory.md) |
| 5 | Effect on persisted state | Fully functional (notice-only, honest) | [stage-05-persisted-effect.md](stage-05-persisted-effect.md) |
| 6 | Condition decay and service | Partially functional | [stage-06-condition-decay-service.md](stage-06-condition-decay-service.md) |
| 7 | Power and load | Partially functional | [stage-07-power-and-load.md](stage-07-power-and-load.md) |
| 8 | Interaction with the enterprise | Partially functional | [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | NAV, resale and repeatability | Fully functional (repeatability unprobed) | [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | Not established (economic) | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Findings

Full register: [findings-and-fixes.md](findings-and-fixes.md).

- **GN-M1 (Medium)** - `security` is shared by the transfer switch and the yard camera; with both installed an unbound rule is ambiguous and `assetId` is hidden from the provider schema.
- **GN-M2 (Medium)** - `service_automation` re-bills the full 160,000 annual fee per wear cycle.
- **GN-M3 (Medium)** - labour upkeep is charged for worn or rule-unbound assets (the generator saves 0 h).
- **GN-M4 (Medium)** - provider schemas hide `linkedId`/`assetId`.
- **GN-M5 (Medium)** - `report_grid_outage` advertises `extend` and reads `cause`, both rejected by the closed validation schema.
- **GN-L1..L6 (Low)** - capacity-based fuel burn, advisory wording, missing last-execution read, worn-out notice mapping, dangling rule after resale, engine service guard.

## Method

[verification.md](verification.md). Every material claim is **source-verified** unless explicitly marked otherwise.
