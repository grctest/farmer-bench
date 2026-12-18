# `security_camera` individual-entity audit

Source-first audit of the `security_camera` automation asset in FarmBench:
purchase, rule binding, the `installedSecurityCameras` gate, the notice-only
Night effect, the `CAMERA_LOSS_SHARE = 0.25` input to `theftDeterrenceFactor`,
condition decay, service, power, observation, NAV and repeatability.

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The asset can be bought, bound,
  powered, executed, worn, serviced, observed and resold, and its deterrence
  really reaches the theft settlement. But the Night effect is notice-only, the
  rule binding is decoupled from the deterrence it is supposed to drive (binding
  only adds wear), the labour credit is not tied to a working asset, deterrence
  is not condition-scaled, and the worn-asset advisory points at a tool that
  refuses.
- **Economic result: Not viable as a profit asset (source-derived).** One
  camera costs 400,000¢ capital plus 30,000¢/yr maintenance and up to 30,000¢ per
  100-night service cycle, while the entire theft-deterrence cash benefit is at
  most 1,875¢/yr (a low-severity theft is 2,500¢ and the camera share is 0.25).
  The only positive line is the 0.1 h/day capacity credit (65,700¢/yr at the
  published 1,800¢/h direct-labour rate, not cash), and that credit is currently
  paid even for a worn-out or unbound camera. Capital is recoverable by resale.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 7 |
| Low | 8 |

Most important:

1. **SC-01 (High)** - theft deterrence never reads the rule or the Night
   execution; binding the `security` rule is the only thing that wears the
   camera, so the rational setup is "buy it and never automate it".
2. **SC-03 (High)** - `automationLabourHoursForState` credits 0.1 h/day for
   every installed camera, including worn-out, unpowered and unbound ones.
3. **SC-08 (Medium)** - deterrence of ≤1,875¢/yr cannot carry 30,000¢/yr
   maintenance plus repairs; the camera is a capital store, not a profit asset.

## Audit basis

Recorded once and reused by every stage document:

- **Seed:** `farmbench` (the `runNightAutomations` default and the documented
  fallback seed).
- **Ruleset:** `realism_v1` (`resolveRunConfig` always stamps it).
- **Opening scenario:** standard difficulty opening from the run-modes catalog
  (10,000,000¢ starting cash, full observability), no perturbation profile.
- **Horizon:** 365 days = 1,460 ticks = one crop year.
- **Runtime:** no public-dispatcher probe was authorized, so no runtime claim is
  made; every behavioural statement is source-verified or explicitly
  not re-probed.

Evidence classes used: **source-verified** (read from current source),
**committed-artifact** (checked-in data/docs), **runtime-probed** (none here),
**historical** (CHANGELOG / prior reports, never used to establish current
status).

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) |
| 2 | Purchase and scale gate | Partially functional | [stage-02-purchase-and-scale-gate.md](stage-02-purchase-and-scale-gate.md) |
| 3 | Rule setup and enabling tools | Partially functional | [stage-03-rule-setup-and-enabling-tools.md](stage-03-rule-setup-and-enabling-tools.md) |
| 4 | Night execution and the advisory trap | Partially functional | [stage-04-night-execution-and-advisory-trap.md](stage-04-night-execution-and-advisory-trap.md) |
| 5 | Effect on persisted state | Partially functional | [stage-05-effect-on-persisted-state.md](stage-05-effect-on-persisted-state.md) |
| 6 | Condition decay and service | Fully functional | [stage-06-condition-decay-and-service.md](stage-06-condition-decay-and-service.md) |
| 7 | Power and load | Partially functional | [stage-07-power-and-load.md](stage-07-power-and-load.md) |
| 8 | Interaction with the enterprise it serves | Partially functional | [stage-08-enterprise-interaction.md](stage-08-enterprise-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | NAV, resale and repeatability | Fully functional | [stage-10-nav-resale-repeatability.md](stage-10-nav-resale-repeatability.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

Companion documents: [findings-and-fixes.md](findings-and-fixes.md) (17 ranked
findings with fixes and regression scenarios) and
[verification.md](verification.md) (method, read list, evidence limits,
reconciliation notes, and prompt-claim corrections).
