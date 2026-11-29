# Auto scraper — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** Purchase gate, rule binding, powered Night execution, a real 0.6 manure multiply, condition/service, observation and NAV are present and wired into the standard tick. Two Low gaps remain (provider schema omission, no resale path); the formerly-Medium worn-out enabling-tool gap (A-F2) is **resolved**. Economic viability **not verifiable** (no dispatcher probe authorized).

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). `runNightAutomations` default seed `'farmbench'`; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog + automation profiles (`automation-profiles.ts`), calibration registry; no live model provider.
- **Opening scenario:** late-game farm with a ≥60-head herd, cash ≥ 4,000,000¢; buy/bind/service/power one scraper; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | `stage-01-identity-and-profile.md` | Fully functional |
| 2 Purchase and scale gate | `stage-02-purchase-and-scale-gate.md` | Fully functional |
| 3 Rule setup and enabling tools | `stage-03-rule-setup-and-enabling-tools.md` | Fully functional |
| 4 Night execution / advisory trap | `stage-04-night-execution-and-advisory-trap.md` | Fully functional |
| 5 Effect on persisted state | `stage-05-effect-on-persisted-state.md` | Fully functional |
| 6 Condition decay and service | `stage-06-condition-decay-and-service.md` | Fully functional |
| 7 Power and load | `stage-07-power-and-load.md` | Mostly functional (A-F1) |
| 8 Interaction with enterprise | `stage-08-interaction-with-enterprise.md` | Fully functional |
| 9 Observation and alerts | `stage-09-observation-and-alerts.md` | Fully functional |
| 10 NAV, resale, repeatability | `stage-10-nav-resale-and-repeatability.md` | Mostly functional (A-F3) |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | Fully functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-and-repeatability.md` | Partially functional |

## Current findings (2)

A-F1 (Low) `get_power_status` exported schema omits `generatedKwh`; A-F3 (Low) no resale/liquidation tool for automation capital.

## Now-fixed / resolved since prior audit

- **A-F2 (formerly Medium) — RESOLVED.** `automationAssetConditionAlerts` (`automation-assets.ts:566-593`) now emits `AUTOMATION_ASSET_WORN_OUT` with `enablingTool:'service_automation'` and a message stating servicing restores the asset for its fee; the stale "buy_automation replaces it" guidance (and its collision with `ALREADY_INSTALLED`) is gone. Prior claim is **historical/committed-artifact**. **source-verified**.
- Automation helpers are not test-only; exported schemas are not empty closed objects; `lat.md/scheduler.md#Capital automation` makes the rule layer authoritative; year-boundary maintenance and nightly still-required labour are posted — all previously resolved, re-verified current.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
