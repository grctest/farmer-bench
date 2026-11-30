# Entity readiness — Generator auto-transfer (`generator_auto_transfer`)

Re-run against current `src/` and `lat.md/`. Evidence: **source-verified**, **committed-artifact**, **runtime-probed** (none authorized), **historical** (stale claims only in resolved section).

## Verdict

**Partially functional.** Purchase (no scale gate), `installGenerator` at purchase, the `generatorUsable`/`powerAvailable` auto-transfer seam, 0.05 L/kW-night fuel burn and two-night reserve alert, `report_grid_outage` response, and NAV are live; the Night effect is honestly notice-only. The substantive gap is G-F1 [Medium]: the transfer switch never accumulates condition wear, so its service obligation is inert. Shared A-F1/A-F3 also remain.

- **Technical support:** partial — power-transfer seam works, but switch wear/service is dead.
- **Economic viability:** **not verifiable** from source alone (2,800,000¢ capital, 160,000¢/yr maintenance, 20 kW / 200 L installed, 0 h saved, 0.1 h/day still required; no authorized run).

## Persona and evidence frame

- Seed `'farmbench'` default (`automation.ts:379`); scheduler passes run seed (`scheduler/index.ts:1871`).
- Ruleset: enabled `security` rule bound to a purchased `generator_auto_transfer`.
- Opening: cash ≥ 2,800,000¢; seeded grid outage via `report_grid_outage`.
- Horizon 365 days / 1 crop year; second season described, not re-run. Runtime **not re-probed**.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Fully functional**. No finding remains open; 3 previously reported finding(s) are resolved at source. See `findings-and-fixes.md` for the evidence chain.

## Stage index

| Stage | Document | Gate result |
| --- | --- | --- |
| 1 Identity and profile | [stage-01](stage-01-identity-and-profile.md) | Pass |
| 2 Purchase and scale gate | [stage-02](stage-02-purchase-and-scale-gate.md) | Pass |
| 3 Rule setup and enabling tools | [stage-03](stage-03-rule-setup-and-enabling-tools.md) | Pass |
| 4 Night execution / advisory trap | [stage-04](stage-04-night-execution-and-advisory-trap.md) | Pass |
| 5 Effect on persisted state | [stage-05](stage-05-effect-on-persisted-state.md) | Pass (honestly notice-only) |
| 6 Condition decay and service | [stage-06](stage-06-condition-decay-and-service.md) | **Fail — G-F1 (Medium)** |
| 7 Power and load | [stage-07](stage-07-power-and-load.md) | Pass with gap A-F1 |
| 8 Interaction with enterprise | [stage-08](stage-08-interaction-with-enterprise.md) | Pass |
| 9 Observation and alerts | [stage-09](stage-09-observation-and-alerts.md) | Pass |
| 10 NAV, resale, repeatability | [stage-10](stage-10-nav-resale-and-repeatability.md) | Pass with gap A-F3 |
| 11 Failure modes and recovery | [stage-11](stage-11-failure-modes-and-recovery.md) | Pass |
| 12 Profit, invariants, repeatability | [stage-12](stage-12-profit-invariants-and-repeatability.md) | Technical partial; economics not verifiable |
| Findings | [findings-and-fixes](findings-and-fixes.md) | 3 current, 1 resolved |
| Verification | [verification](verification.md) | — |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

No finding remains open in current source. 3 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

