# Auto feeder — agentic readiness (source-first re-audit, 2026-11-28)

**Overall verdict: Partially functional.** The asset is purchasable, gated, powered and executes a real 2 kg/head inventory draw at Night; two Mediumgaps remain (no-op notes counted as applied, unbound feeder targets all herds). Economic viability **not verifiable** (no dispatcher probe).

## Recorded context

- **Seed:** `batch025-rerun-2026-11-28` (fixed, nominal; `runNightAutomations` default seed is `'farmbench'`; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog + automation profiles (`automation-profiles.ts`), calibration registry; no live model provider.
- **Opening scenario:** empty farm → herd ≥40 head → buy/bind/service/power one feeder; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; no `runtime-probed` claims. No `bun test`/`lat check`/live provider.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | `stage-01-identity-and-profile.md` | Fully functional (AF-01 doc) |
| 2 Purchase and scale gate | `stage-02-purchase-and-scale-gate.md` | Fully functional |
| 3 Rule setup and enabling tools | `stage-03-rule-setup-and-enabling-tools.md` | Fully functional |
| 4 Night execution / advisory trap | `stage-04-night-execution-and-advisory-trap.md` | Mostly functional (AF-03) |
| 5 Effect on persisted state | `stage-05-effect-on-persisted-state.md` | Mostly functional (AF-04) |
| 6 Condition decay and service | `stage-06-condition-decay-and-service.md` | Fully functional |
| 7 Power and load | `stage-07-power-and-load.md` | Fully functional |
| 8 Interaction with enterprise | `stage-08-interaction-with-enterprise.md` | Mostly functional (AF-04) |
| 9 Observation and alerts | `stage-09-observation-and-alerts.md` | Fully functional (AF-02 doc) |
| 10 NAV, resale, repeatability | `stage-10-nav-resale-and-repeatability.md` | Mostly functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | Mostly functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-and-repeatability.md` | Partially functional |

## Current findings (4)

AF-01 (Low) profile symbols live in a leaf module (doc citation); AF-02 (Medium) "test-only callers" claim refuted (doc correction); AF-03 (Medium) `applied` flag counts no-op notes as applied; AF-04 (Medium) an unbound feeder targets every herd.

## Now-fixed / recent source change

- `NO_OP_EFFECT_CODES` (`automation.ts:54-58`) was expanded on 2026-11-28 to include `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY` (commit `d65e9624`). This improves `executeAutomationAsset`'s `didWork` computation (`:134-137`) but **does not** fix `applied` (`:579`, `:623` still use `notes.length > 0`) — AF-03 remains current. Evidence: **source-verified**.
- `set_automation` reaches `auto_feeder`: `auto_feeder` is a member of `AUTOMATION_RULE_KINDS` (`advanced-systems-state.ts:373`), so the rule is reachable (no gap).

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
