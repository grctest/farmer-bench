# Auto feeder — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** The 2 kg/head feed effect is genuinely live at Night; three cited "test-only" helpers have live callers, contrary to the brief. Economic viability **not verifiable** without runtime.

## Recorded context

- **Seed:** `batch025-auto-feeder` (fixed, recorded; `runNightAutomations` default seed is `'farmbench'` — source-verified at `automation.ts:377`). No dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped automation profiles, no live model provider.
- **Opening scenario:** custom farm with ≥40 head, feeder purchased, `auto_feeder` rule enabled; 4 phases/day, 365-day horizon.
- **Evidence:** source-verified throughout; no `runtime-probed` claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | `stage-01-identity-and-profile.md` | Mostly functional |
| 2 Purchase and scale gate | `stage-02-purchase-and-scale-gate.md` | Fully functional |
| 3 Rule setup and enabling tools | `stage-03-rule-setup-and-enabling-tools.md` | Fully functional |
| 4 Night execution/advisory trap | `stage-04-night-execution-and-advisory-trap.md` | Mostly functional |
| 5 Effect on persisted state | `stage-05-effect-on-persisted-state.md` | Fully functional |
| 6 Condition decay and service | `stage-06-condition-decay-and-service.md` | Fully functional |
| 7 Power and load | `stage-07-power-and-load.md` | Fully functional |
| 8 Interaction with the enterprise | `stage-08-interaction-with-enterprise.md` | Mostly functional |
| 9 Observation and alerts | `stage-09-observation-and-alerts.md` | Fully functional |
| 10 NAV, resale, repeatability | `stage-10-nav-resale-and-repeatability.md` | Mostly functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | Mostly functional |
| 12 Profit/invariants/repeatability | `stage-12-profit-invariants-and-repeatability.md` | Partially functional |

## Top source-verified findings

- **AF-01 (Low):** `AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES` are owned by `engine/automation-profiles.ts` and re-exported by `automation-assets.ts`; use the current owner.
- **AF-02 (Medium):** `automationServiceObservation`/`automationAssetConditionAlerts` and `lowGeneratorReserveAlert` are **not** test-only — live callers at `tools/registry/operations.ts:954-955`, `engine/observe-views.ts:2905`, `:2866`.
- **AF-03 (Medium):** `runNightAutomations` sets `applied: outcome.notes.length > 0`, so a no-op note such as `AUTOMATION_NO_FEED` is logged as applied.

See `findings-and-fixes.md` and `verification.md`.
