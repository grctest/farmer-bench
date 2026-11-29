# Entity readiness — Grain dryer controller (`grain_dryer_controller`)

Re-run against current `src/` and `lat.md/`. Evidence: **source-verified**, **committed-artifact**, **runtime-probed** (none authorized), **historical** (stale claims only in resolved section).

## Verdict

**Partially functional.** Purchase gate, rule binding, powered Night execution, real moisture/fuel effect, condition/service, observation, NAV and the standard tick are live. One Low gap remains (D-F1: dryer capacity/fuel rate fall back to provisional constants when no `state.dryer` seam exists), plus the shared A-F1 (schema) and A-F3 (NAV-only resale).

- **Technical support:** supported with three Low gaps; no Critical/High defect reproduces.
- **Economic viability:** **not verifiable** from source alone (900,000¢ capital, 70,000¢/yr maintenance, 8 kW, 0.25 h/day hands are source-derived; no authorized 365-day run).

## Persona and evidence frame

- Seed `'farmbench'` default (`automation.ts:379`); scheduler passes run seed (`scheduler/index.ts:1871`).
- Ruleset: enabled `overnight_work_continuation` bound to a purchased `grain_dryer_controller`.
- Opening: ≥60 grain acres with a wet `bu` lot carrying `moisturePct`, cash ≥ 900,000¢.
- Horizon 365 days / 1 crop year; second season described, not re-run. Runtime **not re-probed**.

## Stage index

| Stage | Document | Gate result |
| --- | --- | --- |
| 1 Identity and profile | [stage-01](stage-01-identity-and-profile.md) | Pass |
| 2 Purchase and scale gate | [stage-02](stage-02-purchase-and-scale-gate.md) | Pass |
| 3 Rule setup and enabling tools | [stage-03](stage-03-rule-setup-and-enabling-tools.md) | Pass |
| 4 Night execution / advisory trap | [stage-04](stage-04-night-execution-and-advisory-trap.md) | Pass |
| 5 Effect on persisted state | [stage-05](stage-05-effect-on-persisted-state.md) | Pass with gap D-F1 |
| 6 Condition decay and service | [stage-06](stage-06-condition-decay-and-service.md) | Pass |
| 7 Power and load | [stage-07](stage-07-power-and-load.md) | Pass with gap A-F1 |
| 8 Interaction with enterprise | [stage-08](stage-08-interaction-with-enterprise.md) | Pass |
| 9 Observation and alerts | [stage-09](stage-09-observation-and-alerts.md) | Pass |
| 10 NAV, resale, repeatability | [stage-10](stage-10-nav-resale-and-repeatability.md) | Pass with gap A-F3 |
| 11 Failure modes and recovery | [stage-11](stage-11-failure-modes-and-recovery.md) | Pass |
| 12 Profit, invariants, repeatability | [stage-12](stage-12-profit-invariants-and-repeatability.md) | Technical pass; economics not verifiable |
| Findings | [findings-and-fixes](findings-and-fixes.md) | 3 current, 1 resolved |
| Verification | [verification](verification.md) | — |

## Current findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| D-F1 | Low | Dryer capacity/fuel fall back to provisional constants with no `state.dryer` |
| A-F1 | Low | `get_power_status` exported schema omits `generatedKwh` |
| A-F3 | Low | No cash-resale path for automation capital |

Resolved: worn-out alert now names `service_automation`; "test-only caller" claim refuted; provider schemas generated. See `findings-and-fixes.md`.
