# Entity readiness — Irrigation controller (`irrigation_controller`)

## Verdict

**Partially functional.** The purchase gate, rule binding, powered Night execution, real effect, condition/service, observation and NAV are present in current source and wired into the standard tick, but the stage gates do not all pass: a misleading worn-out enabling tool, a provider schema omission, no resale path and a dead Night asset effect remain. All claims below are **source-verified** direct reads; no runtime probe was executed.

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** **not verifiable** from source alone. Posted costs are source-derived; no fixed-seed 365-day dispatcher run was authorized, so no runtime profitability claim is made.

## Persona and evidence frame

- Seed: 'farmbench' (engine default; standard scheduler passes the run seed)
- Ruleset: standard systems (createStandardSystems), ruleset default
- Opening: late-game opening with the target enterprise already at/above min scale, cash >= capital
- Horizon: 365 days / 1 crop year; a second season is described but not re-run

## Stage index

- [Identity and profile](01-identity-and-profile.md)
- [Purchase and scale gate](02-purchase-and-scale-gate.md)
- [Rule setup and enabling tools](03-rule-setup-and-enabling-tools.md)
- [Night execution and advisory trap](04-night-execution-and-advisory-trap.md)
- [Effect on persisted state](05-effect-on-persisted-state.md)
- [Condition decay and service](06-condition-decay-and-service.md)
- [Power and load](07-power-and-load.md)
- [Interaction with the enterprise](08-interaction-with-enterprise.md)
- [Observation and alerts](09-observation-and-alerts.md)
- [NAV, resale and repeatability](10-nav-resale-and-repeatability.md)
- [Failure modes and recovery](11-failure-modes-and-recovery.md)
- [Profit, invariants and repeatability](12-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| A-F1 | Low | get_power_status exported schema omits generatedKwh |
| A-F2 | Medium | Worn-out alert names the wrong enabling tool |
| A-F3 | Low | No resale/liquidation tool for automation capital |
| I-F1 | Critical | Irrigation controller asset effect never executes at Night |
| I-F2 | Medium | set_automation accepts an irrigation assetId binding the Night loop ignores |
