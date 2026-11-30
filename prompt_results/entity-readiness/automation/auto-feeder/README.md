# Auto feeder — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Fully functional.** No finding remains in current source. The asset is scale-gated, rule-bound, powered, wears with real work and executes a 2 kg/head inventory draw; `applied` now tracks real work and an unbound feeder no longer targets every herd. Economic viability is not verifiable without a runtime probe.

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). `runNightAutomations` default seed is `'farmbench'`; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog + automation profiles (`automation-profiles.ts`), calibration registry; no live model provider.
- **Opening scenario:** empty farm → herd ≥40 head → buy/bind/service/power one feeder; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Fully functional**. No finding remains open; 6 previously reported finding(s) are resolved at source. See `findings-and-fixes.md` for the evidence chain.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | `stage-01-identity-and-profile.md` | Mostly functional (AF-01 doc) |
| 2 Purchase and scale gate | `stage-02-purchase-and-scale-gate.md` | Fully functional |
| 3 Rule setup and enabling tools | `stage-03-rule-setup-and-enabling-tools.md` | Fully functional |
| 4 Night execution / advisory trap | `stage-04-night-execution-and-advisory-trap.md` | Mostly functional (AF-03) |
| 5 Effect on persisted state | `stage-05-effect-on-persisted-state.md` | Mostly functional (AF-04) |
| 6 Condition decay and service | `stage-06-condition-decay-and-service.md` | Fully functional |
| 7 Power and load | `stage-07-power-and-load.md` | Fully functional |
| 8 Interaction with enterprise | `stage-08-interaction-with-enterprise.md` | Mostly functional (AF-04) |
| 9 Observation and alerts | `stage-09-observation-and-alerts.md` | Mostly functional (AF-02 doc) |
| 10 NAV, resale, repeatability | `stage-10-nav-resale-and-repeatability.md` | Mostly functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | Mostly functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-and-repeatability.md` | Partially functional |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

No finding remains open in current source. 6 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

