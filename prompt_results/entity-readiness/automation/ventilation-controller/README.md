# Entity readiness — Ventilation controller (`ventilation_controller`)

Re-run against current `src/` and `lat.md/` (direct reads). Evidence labels: **source-verified** (current source read), **committed-artifact** (dated file, not proof of today's behaviour), **runtime-probed** (only if a dispatcher run was executed — none was authorized here).

## Verdict

**Partially functional.** The full capital/Night loop exists and is live: profile purchase gate, `frost_heater` rule binding, powered Night execution, real `+0.5` herd-health effect, condition/service, observation, NAV and the standard tick. Two Low defects remain (public `get_power_status` schema omits `generatedKwh`; automation capital has no cash-resale path). No Critical/High defect reproduces for this entity.

- **Technical support:** supported, with the two Low gaps below.
- **Economic viability:** **not verifiable** from source alone. Capital (1,800,000¢), maintenance (120,000¢/yr), power (4 kW) and 0.25 h/day still-required hands are source-derived (`automation-profiles.ts#...`, `automation.ts#chargeAutomationLabourNight`); no fixed-seed 365-day dispatcher run was authorized, so no profitability claim is made. A standing rule with no executed effect is not profitability, but here the effect does execute when powered and bound.

## Persona and evidence frame

- Seed: `'farmbench'` (engine default in `automation.ts#runNightAutomations`; scheduler passes the run seed at `scheduler/index.ts#createSchedulerSystem`).
- Ruleset: standard systems; rule kind `frost_heater` bound to the purchased `ventilation_controller`.
- Opening: late-game scenario with ≥40 confinement head and cash ≥ 1,800,000¢.
- Horizon: 365 days / 1 crop year; second season described from persisted-state design, not re-run.
- Runtime behavior: **not re-probed** (no public-dispatcher probe authorized).

## Stage index

| Stage | Document | Gate result |
| --- | --- | --- |
| 1 Identity and profile | [stage-01](stage-01-identity-and-profile.md) | Pass |
| 2 Purchase and scale gate | [stage-02](stage-02-purchase-and-scale-gate.md) | Pass |
| 3 Rule setup and enabling tools | [stage-03](stage-03-rule-setup-and-enabling-tools.md) | Pass |
| 4 Night execution / advisory trap | [stage-04](stage-04-night-execution-and-advisory-trap.md) | Pass |
| 5 Effect on persisted state | [stage-05](stage-05-effect-on-persisted-state.md) | Pass |
| 6 Condition decay and service | [stage-06](stage-06-condition-decay-and-service.md) | Pass |
| 7 Power and load | [stage-07](stage-07-power-and-load.md) | Pass |
| 8 Interaction with enterprise | [stage-08](stage-08-interaction-with-enterprise.md) | Pass |
| 9 Observation and alerts | [stage-09](stage-09-observation-and-alerts.md) | Pass |
| 10 NAV, resale, repeatability | [stage-10](stage-10-nav-resale-and-repeatability.md) | Pass with gap A-F3 |
| 11 Failure modes and recovery | [stage-11](stage-11-failure-modes-and-recovery.md) | Pass |
| 12 Profit, invariants, repeatability | [stage-12](stage-12-profit-invariants-and-repeatability.md) | Technical pass; economics not verifiable |
| Findings | [findings-and-fixes](findings-and-fixes.md) | 2 current, 1 resolved |
| Verification | [verification](verification.md) | — |

## Current findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| A-F1 | Low | `get_power_status` exported closed schema omits `generatedKwh` |
| A-F3 | Low | No cash-resale tool for automation capital (NAV-only residual) |

Resolved / no longer reproducing: the worn-out alert now names `service_automation` (was `buy_automation`); the "test-only caller" claim is refuted; provider schemas are generated closed objects, not empty. See `findings-and-fixes.md`.
