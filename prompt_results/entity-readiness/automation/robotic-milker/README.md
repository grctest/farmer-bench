# Robotic milker — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** The `set_milking` rule is reachable, wears with real work and reports `applied` correctly; one Medium seam remains: the effect stamps the milking clock but does not create a saleable milk lot, which the brief must state honestly. Economic viability is not verifiable.

- **Technical support:** purchase, rule, power and a consequential stamp are source-verified; direct milk minting is correctly absent.
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). `runNightAutomations` default seed `'farmbench'`; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog + automation profiles (`automation-profiles.ts`), calibration registry; no live model provider.
- **Opening scenario:** empty farm → dairy herd ≥40 head → buy/bind `set_milking`/service/power one milker; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 1 finding(s) remain open; 4 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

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

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

1 finding(s) remain open in current source: RM-02 (MEDIUM). 4 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

