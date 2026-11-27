# Entity readiness audit: Auto scraper (`auto_scraper`)

Evidence class legend: **source-verified** (read from current source in this audit), **committed-artifact** (dated file, not re-run), **runtime-probed** (a probe actually executed — none here), **historical** (prior report). No `bun test`, full check chain or live provider was run.

## Verdict

**Overall: Partially functional.** Technical support: partial. Economic viability: **not verifiable** by source-only audit (no fixed-seed dispatcher probe executed).

## Persona recorded (not probed)

Seed 1 (fixed, recorded only), standard ruleset, opening scenario: 60+ head beef/dairy herd, opening day 1, 365-day horizon; horizon 365 days. `runNightAutomations` default seed is `'farmbench'` in source. This scenario is recorded for reproducibility, not claimed as a runtime probe.

## Profile as source-verified

| Field | Value | Source |
|---|---|---|
| capital | 4,000,000¢ | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` |
| annual maintenance | 240,000¢ | same |
| power | 2 kW | same |
| hours saved / still required | 1 / 0.25 h/day | same |
| minimum scale | 60 head (head) | same |
| rule kind | `overnight_work_continuation` | same |

## Stage documents

- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) — Identity and profile
- [stage-02-purchase-and-scale-gate.md](stage-02-purchase-and-scale-gate.md) — Purchase and scale gate
- [stage-03-rule-setup-and-enabling-tools.md](stage-03-rule-setup-and-enabling-tools.md) — Rule setup and enabling tools
- [stage-04-night-execution-and-advisory-trap.md](stage-04-night-execution-and-advisory-trap.md) — Night execution and the advisory trap
- [stage-05-effect-on-persisted-state.md](stage-05-effect-on-persisted-state.md) — Effect on persisted state
- [stage-06-condition-decay-and-service.md](stage-06-condition-decay-and-service.md) — Condition decay and service
- [stage-07-power-and-load.md](stage-07-power-and-load.md) — Power and load
- [stage-08-interaction-with-enterprise.md](stage-08-interaction-with-enterprise.md) — Interaction with the enterprise it serves
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) — Observation and alerts
- [stage-10-nav-resale-and-repeatability.md](stage-10-nav-resale-and-repeatability.md) — NAV, resale and repeatability
- [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md) — Failure modes and recovery
- [stage-12-profit-invariants-and-repeatability.md](stage-12-profit-invariants-and-repeatability.md) — Profit, invariants and repeatability

## Cross-cutting traces

`src/farmbench/tools/registry/operations.ts#operationsToolEntries` registers `buy_automation`, `set_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status` with no `inputSchema`. `src/farmbench/tools/registry.ts#toolViewFor` and `#exportToolSchemas` therefore publish `{type:'object', additionalProperties:false}` with **no** `properties`, while handlers read `assetKind`/`kind`, `linkedId`, `assetId`, `ruleType`/`rule_type`/`kind`, `triggerPct`, `amount`, `days`. `src/farmbench/runner/tool-validation.ts#validateToolArgs` treats an absent schema as permissive, so a caller who knows the hidden names succeeds, but a schema-following provider cannot construct the call. Evidence: source-verified.

Other shared traces: `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `lat.md/scheduler.md#Capital automation` (documentation drift noted in F-02).

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
