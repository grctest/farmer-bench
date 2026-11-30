# Agent readiness v6 re-run — the seasonal-hiring farmer (prompt 87)

Audit control (re-run 2026-11-29): seed **1** (recorded, **not executed**); ruleset **`standard`** (README.md:13); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization); runtime is **not runtime-probed**. Claims are **source-verified** (current `src/farmbench`), **committed-artifact** (CHANGELOG/reference) or **historical** (prior report).

## Overall verdict

- **Technical support: Partially functional.** Hiring, onboarding ramp, morale/payroll and Night labour domains are live; the onboarding ramp readout is now fully wired (H-03 resolved). Two exploitable/gap seams remain: reliability and no-show odds are caller-authored without a market ceiling (H-02), and `resolveNightEmergency` has no Night caller (H-01).
- **Economic viability: Not verifiable.** No persona-pure fixed-seed A/B; the published scripted driver is unprofitable on seeds 1–3 (`README.md:3`) and is not this persona.

## Scope

Prompt 87 stages 1–7: market timing, onboarding, morale/retention, payroll and emergency cover. Skill training, specialty assignment, safety exposure and production planning are out of scope except where a hiring decision changes them.

## Severity counts — Critical 0, High 2, Medium 0, Low 1 (plus 1 resolved)

## Stage documents

| Stage | Verdict | Document | Top issue |
|---|---|---|---|
| 1 Orientation | Functional (source-only) | [stage-1-orientation.md](stage-1-orientation.md) | Pool/payroll facts observable before hiring. |
| 2 Market timing | Partially functional | [stage-2-market-timing.md](stage-2-market-timing.md) | H-02: reliability/no-show caller-authored. |
| 3 Onboarding | Functional (source-only) | [stage-3-onboarding.md](stage-3-onboarding.md) | H-03 resolved: published `rampDaysRemaining`. |
| 4 Morale and retention | Partially functional | [stage-4-morale-and-retention.md](stage-4-morale-and-retention.md) | Quit/wage paths live; no dedicated reserve readout (H-04). |
| 5 Payroll | Partially functional | [stage-5-payroll.md](stage-5-payroll.md) | Incremental penalties/postings live; relief is domain-driven. |
| 6 Emergencies | Not functional for auto cover | [stage-6-emergencies.md](stage-6-emergencies.md) | H-01: resolver is caller-invoked only. |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) | No persona-pure fixed-seed A/B. |

## Top open issues

1. **H-01 (High):** `resolveNightEmergency` has no Night caller — cover is an explicit Evening decision.
2. **H-02 (High):** reliability 0.98 / noShowProb 0 can be declared at base cost, defeating the market trade-off.
3. **H-04 (Low):** reserve bond/wage numbers have no dedicated status readout.

## Now-fixed / resolved items

**H-03 (was Medium) — RESOLVED against current source, source-verified.** `onboardingRampDaysRemaining` (`engine/labour-ramp.ts:67`) is published as `rampDaysRemaining` by the hire tool (`tools/registry/labor.ts:703`), consumed by observation (`engine/observe-alerts.ts:2206`) and task planning (`engine/task-assignments.ts:911`); elapsed-day logic is live (`labour-ramp.ts:92`). It is no longer an open finding.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Low 1. Resolved since prior audit: H-01.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
