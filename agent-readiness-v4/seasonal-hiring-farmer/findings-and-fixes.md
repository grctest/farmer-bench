# Findings and fixes — seasonal-hiring farmer (v4)

Severity-ranked, re-derived against current source. v1/v2 have no folder for prompt 87; v3 findings were consulted and each item re-verified. No scenario-specific runtime probe was rerun: every finding is **source-verified, runtime not re-probed**, including the reference-year numbers read from `docs/reference/scripted-year-baseline.json`. No probe result is fabricated.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| SH-4 | Medium | still-open | FIXED | Quit roll now uses resignation risk and pay lateness. |
| SH-7 | Low | NEW | FIXED | Comp premium priced on covered share of pay. |
| SH-1 | High | NEW | still-open | Phase still caller-supplied; `isPeak` now echoed. |
| SH-2 | High | NEW | still-open | Ramp still skill-gated, no elapsed days. |
| SH-3 | High | NEW | still-open | Overdue wages still filtered from payable wall. |
| SH-5 | Medium | NEW | still-open | One hire still adds no work-order slot. |
| SH-6 | Medium | NEW | still-open | No crew pay/deadline readout. |
| SH-8 | Info | NEW | still-open | Emergencies still manual-only. |
| SH-9 | Info | still-open | PARTIAL | Seeds 2/3 profitable; no staffed reference. |

## SH-4 — Medium — FIXED

**Evidence.** `src/farmbench/engine/labor-system.ts:755-769` computes `quitProbability = Math.max(QUIT_PROBABILITY, resignationRisk(updated.fatigue, payrollOverdueDays > 0))` for the Night quit draw, replacing the fixed 0.05 roll. **Fix.** None.

## SH-7 — Low — FIXED

**Evidence.** `src/farmbench/tools/registry/labor-payroll.ts:60-80` derives `coveredShare` from covered workers' settled pay and prices `premiumCents = workersCompPremiumCents(round(amountCents * coveredShare))`. **Fix.** None.

## SH-1 — High — still-open

**Evidence.** `src/farmbench/tools/registry/labor.ts:106-107` and `:507-508` still read `seasonPhase` only from args (default `'normal'`); no calendar derivation. `get_hire_market` now returns `seasonPhase`/`isPeak` (`:532-533`), which is an observability improvement but not a timing fix. **Fix.** Default from `marketPhaseForDay(state.clock.day)`, keep explicit override, and add phase to observation.

## SH-2 — High — still-open

**Evidence.** `src/farmbench/engine/labour-ramp.ts:18-28` still returns 0 for `skill >= 0.8` and a fixed 14/16 days otherwise, with no hire-day input. **Fix.** Interpolate by elapsed days and publish `rampDaysRemaining`.

## SH-3 — High — still-open

**Evidence.** `src/farmbench/engine/finance/obligations-night.ts:63-75` skips items with `ordinal < start`; the `payroll-now` fallback (`:77-103`) only fires when no due stamp exists. **Fix.** Always emit a live `payroll-now` item while `wagesPayableCents > 0`.

## SH-5 — Medium — still-open

**Evidence.** `src/farmbench/engine/scheduler/capacity.ts:244-256` returns `max(1, effectiveCrew - 1)` with a positive reserve. **Fix.** Subtract reserve hours from `crewHours` instead of consuming a whole slot.

## SH-6 — Medium — still-open

**Evidence.** `src/farmbench/engine/observe.ts#readiness.crew:768-788` has no pay/accrual/ramp fields; `get_worker_performance` still needs an explicit `workerId`. **Fix.** Add `payAccruedCents`, `payrollOverdueDays` and `rampDaysRemaining` to `CrewReadinessObservation`.

## SH-8 — Info — still-open

**Evidence.** `resolveNightEmergency` is referenced by its tool (`src/farmbench/tools/registry/labor.ts:1107`) and the engine declaration only; no Night hazard generator. **Fix.** Add a seeded Night hazard pass or document manual-only semantics.

## SH-9 — Info — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1 −478,835c, seeds 2/3 profitable, floor enforced; no staffed-crew NAV reference exists. **Fix.** Publish a staffed seed reference after external calibration.

## v3 findings closed by applied fixes

SH-4 and SH-7 are verified closed by the post-v3 crew/retention and payroll remediation. SH-1, SH-2, SH-3, SH-5, SH-6 and SH-8 remain open; SH-9 is partially closed by the reference-year rebalance. No NEW or REGRESSED defects in v4.
