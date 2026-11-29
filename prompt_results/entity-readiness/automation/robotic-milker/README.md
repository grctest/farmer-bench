# Robotic milker — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** The asset is purchasable, scale-gated, powered and its `set_milking` rule executes at Night (the formerly-High RM-01 gap is **resolved**). Its effect is a stamped milking clock, not a milk lot, and the `applied` flag over-reports no-ops. Four gaps remain. Economic viability **not verifiable** (no dispatcher probe authorized).

- **Technical support:** purchase, rule, power and a consequential stamp are source-verified; direct milk minting is correctly absent.
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). `runNightAutomations` default seed `'farmbench'`; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog + automation profiles (`automation-profiles.ts`), calibration registry; no live model provider.
- **Opening scenario:** empty farm → dairy herd ≥40 head → buy/bind `set_milking`/service/power one milker; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | `stage-01-identity-and-profile.md` | Mostly functional (RM-04 doc) |
| 2 Purchase and scale gate | `stage-02-purchase-and-scale-gate.md` | Fully functional |
| 3 Rule setup and enabling tools | `stage-03-rule-setup-and-enabling-tools.md` | Fully functional (RM-01 resolved) |
| 4 Night execution / advisory trap | `stage-04-night-execution-and-advisory-trap.md` | Mostly functional (RM-03) |
| 5 Effect on persisted state | `stage-05-effect-on-persisted-state.md` | Mostly functional (RM-02) |
| 6 Condition decay and service | `stage-06-condition-decay-and-service.md` | Fully functional |
| 7 Power and load | `stage-07-power-and-load.md` | Fully functional |
| 8 Interaction with enterprise | `stage-08-interaction-with-enterprise.md` | Mostly functional (RM-02) |
| 9 Observation and alerts | `stage-09-observation-and-alerts.md` | Mostly functional (RM-05 doc) |
| 10 NAV, resale, repeatability | `stage-10-nav-resale-and-repeatability.md` | Mostly functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | Mostly functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-and-repeatability.md` | Partially functional |

## Current findings (4)

RM-02 (Medium) `autoMilking` is stamp-only — no milk lot minted; RM-03 (Medium) `applied` flag counts no-op notes as applied; RM-04 (Low) profile symbols live in a leaf module; RM-05 (Medium) "test-only callers" claim refuted (doc correction).

## Now-fixed / resolved since prior audit

- **RM-01 (formerly High) — RESOLVED.** `AUTOMATION_RULE_KINDS` (`state/advanced-systems-state.ts`) includes `'set_milking'`; `set_automation` validates against it (`tools/registry/operations.ts`); `runNightAutomations` routes `set_milking` to the robotic-milker asset (`automation.ts:522-530`, `:586-587`). The "advertised but unreachable" seam does **not** exist. Prior claim is **historical/committed-artifact**. **source-verified**.
- `NO_OP_EFFECT_CODES` (`automation.ts`) expanded; `didWork` correct but `applied` unchanged, so RM-03 remains current.
- `assetForRule(state,'set_milking',herdId)` also serves as a dairy-parlor capacity lookup (`scheduler/capacity.ts`), as the brief notes.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
