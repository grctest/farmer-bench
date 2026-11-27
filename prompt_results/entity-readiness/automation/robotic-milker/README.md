# Robotic milker — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** The asset is purchasable, rule-bindable and executes at Night, but its effect is a deliberate stamp-only seam (no milk lot). The brief's claimed `set_milking` rule-kind gap is **refuted** by current source. Economic viability **not verifiable** without runtime.

## Recorded context

- **Seed:** `batch025-robotic-milker` (fixed, recorded; `runNightAutomations` default `'farmbench'`). No dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped automation profiles, no live model provider.
- **Opening scenario:** custom dairy herd ≥40 head, milker purchased, `set_milking` rule enabled; 4 phases/day, 365-day horizon.
- **Evidence:** source-verified throughout; no `runtime-probed` claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | `stage-01-identity-and-profile.md` | Mostly functional |
| 2 Purchase and scale gate | `stage-02-purchase-and-scale-gate.md` | Fully functional |
| 3 Rule setup and enabling tools | `stage-03-rule-setup-and-enabling-tools.md` | Fully functional (claim refuted) |
| 4 Night execution/advisory trap | `stage-04-night-execution-and-advisory-trap.md` | Mostly functional |
| 5 Effect on persisted state | `stage-05-effect-on-persisted-state.md` | Mostly functional |
| 6 Condition decay and service | `stage-06-condition-decay-and-service.md` | Fully functional |
| 7 Power and load | `stage-07-power-and-load.md` | Fully functional |
| 8 Interaction with the enterprise | `stage-08-interaction-with-enterprise.md` | Mostly functional |
| 9 Observation and alerts | `stage-09-observation-and-alerts.md` | Fully functional |
| 10 NAV, resale, repeatability | `stage-10-nav-resale-and-repeatability.md` | Mostly functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | Mostly functional |
| 12 Profit/invariants/repeatability | `stage-12-profit-invariants-and-repeatability.md` | Partially functional |

## Top source-verified findings

- **RM-01 (High):** `set_milking` **is** a member of `AUTOMATION_RULE_KINDS` (`state/advanced-systems-state.ts:376`), so `set_automation` can register it; `lat.md/scheduler.md:61` and `entity-readiness-implementation.md:31` agree. The brief's "advertised but unreachable seam gap" no longer exists.
- **RM-02 (Medium):** `autoMilking` only stamps `missedMilkings:0`, `lastMilkDay`, `lastMilkYear` (`automation-effects.ts:215-247`) and mints no milk lot; milk remains on the gated collect path. This is honest but means the 18,000,000¢ asset does not itself create saleable milk.
- **RM-03 (Medium):** `applied` flag over-inclusive in the Night execution log (`automation.ts:577`, `:621`).

See `findings-and-fixes.md` and `verification.md`.
