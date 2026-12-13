# Security camera (`security_camera`) - entity-readiness audit

- Prompt: `prompts/plan-prompt/automation-09-security-camera.md`
- Target: `prompt_results/entity-readiness/automation/security-camera/`
- Evidence basis: **source-only**. No dispatcher probe, no 365-day run, no live provider.
- Fixed setup recorded for any future probe: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days. Nothing was run.

## Overall verdict

**Partially functional.** The camera's real value is the live deterrence seam: `installedSecurityCameras` (condition > 0 and power) starts `theftDeterrenceFactor` at `CAMERA_LOSS_SHARE = 0.25`, which the theft-night settlement multiplies by controls and a fresh patrol and clamps to [0.05, 1]. The Night effect is honestly notice-only. But condition only decays when a `security` rule actually executes the camera, so an unbound camera deters theft forever without upkeep; and `security` is shared with the transfer switch while `assetId` is hidden. Economic viability is **not established**.

Severity counts: **Critical 0 / High 0 / Medium 6 / Low 6**.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-01-identity-profile.md](stage-01-identity-profile.md) |
| 2 | Purchase and scale gate | Fully functional (schema defect) | [stage-02-purchase-scale-gate.md](stage-02-purchase-scale-gate.md) |
| 3 | Rule setup and enabling tools | Partially functional | [stage-03-rule-setup-enabling-tools.md](stage-03-rule-setup-enabling-tools.md) |
| 4 | Night execution and advisory trap | Fully functional | [stage-04-night-execution-advisory.md](stage-04-night-execution-advisory.md) |
| 5 | Effect on persisted state | Partially functional (notice-only honest; deterrence real) | [stage-05-persisted-effect.md](stage-05-persisted-effect.md) |
| 6 | Condition decay and service | Partially functional | [stage-06-condition-decay-service.md](stage-06-condition-decay-service.md) |
| 7 | Power and load | Partially functional | [stage-07-power-and-load.md](stage-07-power-and-load.md) |
| 8 | Interaction with the enterprise | Partially functional | [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | NAV, resale and repeatability | Fully functional (repeatability unprobed) | [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | Not established (economic) | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Findings

Full register: [findings-and-fixes.md](findings-and-fixes.md).

- **SC-M1 (Medium)** - `security` is shared by the camera and transfer switch; with both installed an unbound rule is ambiguous and `assetId` is hidden.
- **SC-M2 (Medium)** - `service_automation` re-bills the full 30,000 annual fee per wear cycle.
- **SC-M3 (Medium)** - labour saving credited for worn or rule-unbound cameras.
- **SC-M4 (Medium)** - provider schemas hide `linkedId`/`assetId`.
- **SC-M5 (Medium)** - `report_grid_outage` advertises `extend` and reads `cause`, both rejected by the closed validation schema.
- **SC-M6 (Medium)** - camera condition only decays when a rule executes it; an unbound camera keeps full deterrence permanently, so C-F1 is resolved only for rule-bound cameras.
- **SC-L1..L6 (Low)** - advisory wording, missing last-execution read, worn-out notice mapping, dangling rule after resale, engine service guard, one camera saturates the loss share.

## Method

[verification.md](verification.md). Every material claim is **source-verified** unless explicitly marked otherwise.
