# Entity readiness — Irrigation controller (`irrigation_controller`)

Re-run against current `src/` and `lat.md/`. Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none authorized), **historical** (prior claims no longer reproducing).

## Verdict

**Partially functional.** Purchase gate, timer work-order path, rule binding, powered Night path, condition/service, observation and NAV are live — but the controller's own advertised effect is dead: `autoIrrigationTuning` (+2 uniformity/night, `AUTO_IRRIGATION_UNIFORMITY_GAIN`) has no live caller, and an `irrigation_timer` rule's `assetId` binding is accepted yet ignored. These are Critical/High for this entity because the prompt requires both paths traced to persisted field water.

- **Technical support:** partial — work-order path works; the controller tuning seam does not execute.
- **Economic viability:** **not verifiable** from source alone. 1,200,000¢ capital, 90,000¢/yr maintenance, 2 kW and 0.25 h/day still-required hands are source-derived; no fixed-seed 365-day dispatcher run was authorized.

## Persona and evidence frame

- Seed: `'farmbench'` default (`automation.ts#runNightAutomations`:379); scheduler passes run seed (`scheduler/index.ts`:1871–1875).
- Ruleset: enabled `irrigation_timer` bound to a purchased `irrigation_controller` with `assetId`.
- Opening: ≥40 irrigated acres with tracked pivots, cash ≥ 1,200,000¢.
- Horizon: 365 days / 1 crop year; second season described, not re-run.
- Runtime: **not re-probed**.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Fully functional**. No finding remains open; 3 previously reported finding(s) are resolved at source. See `findings-and-fixes.md` for the evidence chain.

## Stage index

| Stage | Document | Gate result |
| --- | --- | --- |
| 1 Identity and profile | [stage-01](stage-01-identity-and-profile.md) | Pass |
| 2 Purchase and scale gate | [stage-02](stage-02-purchase-and-scale-gate.md) | Pass |
| 3 Rule setup and enabling tools | [stage-03](stage-03-rule-setup-and-enabling-tools.md) | Pass with gap I-F2 |
| 4 Night execution / advisory trap | [stage-04](stage-04-night-execution-and-advisory-trap.md) | Pass; see I-F1 |
| 5 Effect on persisted state | [stage-05](stage-05-effect-on-persisted-state.md) | **Fail — I-F1 (Critical)** |
| 6 Condition decay and service | [stage-06](stage-06-condition-decay-and-service.md) | Pass; tuning seam never wears |
| 7 Power and load | [stage-07](stage-07-power-and-load.md) | Pass with gap A-F1 |
| 8 Interaction with enterprise | [stage-08](stage-08-interaction-with-enterprise.md) | Partial (tuning seam dead) |
| 9 Observation and alerts | [stage-09](stage-09-observation-and-alerts.md) | Pass |
| 10 NAV, resale, repeatability | [stage-10](stage-10-nav-resale-and-repeatability.md) | Pass with gap A-F3 |
| 11 Failure modes and recovery | [stage-11](stage-11-failure-modes-and-recovery.md) | Pass |
| 12 Profit, invariants, repeatability | [stage-12](stage-12-profit-invariants-and-repeatability.md) | Technical partial; economics not verifiable |
| Findings | [findings-and-fixes](findings-and-fixes.md) | 4 current, 1 resolved |
| Verification | [verification](verification.md) | — |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

No finding remains open in current source. 3 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

