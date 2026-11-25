# Findings and fixes — seasonal-hiring farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed** (reference figures are **committed-artifact**). Prior v3/v4 IDs were used only as leads; two v4 findings are visibly closed and not re-listed.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| SH-01 | High | 2 | still-open | Caller-supplied season phase. |
| SH-02 | High | 3 | still-open | Constant ramp, no elapsed-day completion. |
| SH-03 | High | 5 | still-open | Overdue payroll drops from payable wall. |
| SH-07 | High | 7 | not verifiable | No staffed reference; seed 1 negative. |
| SH-04 | Medium | 4 | still-open | Hired slot discarded by capacity reserve. |
| SH-05 | Medium | 1 | still-open | No pay/lateness readout in readiness. |
| SH-06 | Info | 6 | still-open | Emergency resolver is manual-only. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| SH-01 | High | 2 | `seasonPhase` is read only from args, default `normal`; no calendar derivation. | `src/farmbench/tools/registry/labor.ts` (`:106`, `:507`) | Default from a `marketPhaseForDay(state.clock.day)` derivation, keep explicit override, and add phase to observation. | Peak-day hire without explicit phase receives surge pricing. | Explicit phase override still honored. | — |
| SH-02 | High | 3 | Ramp returns fixed 14/16 days by skill with no hire-day input. | `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` (`:18`) | Interpolate remaining days by elapsed days since hire and publish `rampDaysRemaining`. | Low-skill hire becomes fully productive after the ramp. | Peak-phase hire gets the extra extension, then recovers. | — |
| SH-03 | High | 5 | Stamped overdue payroll items are skipped by the payable wall. | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (`:63-103`) | Always emit a live `payroll-now` item while `wagesPayableCents > 0`, even with a due stamp. | Overdue wages appear in `get_upcoming_obligations`. | Paid wages produce no payable item. | — |
| SH-07 | High | 7 | No staffed-crew counterfactual; seed 1 reference negative. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | Publish a fixed-seed staffed-crew reference/counterfactual; keep floor calibration external. | Timely crew NAV exceeds thin crew under fixed seed. | Late payroll posts the incremental penalty. | — |
| SH-04 | Medium | 4 | Capacity can discard a hired slot via `max(1, effectiveCrew-1)`. | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:79`) | Subtract reserve hours from `crewHours` instead of consuming a whole slot. | One hire adds one schedulable slot. | No reserve leaves the floor slot intact. | — |
| SH-05 | Medium | 1 | Readiness crew lacks pay-accrual/lateness fields. | `src/farmbench/engine/observe.ts` (`:326`) | Add `payAccruedCents` and `payrollOverdueDays` to the crew readiness observation. | Agent sees accrued pay before the deadline. | No hires yields empty/zero pay fields. | — |
| SH-06 | Info | 6 | No Night hazard generator calls `resolveNightEmergency`. | `src/farmbench/engine/labour-management.ts#resolveNightEmergency` (`:247`) | Add a seeded Night hazard pass that calls the resolver, or document manual-only semantics in `lat.md/machinery-labor`. | A Night hazard produces a resolvable emergency. | A reserve with no hazard posts no loss. | — |

## Note on closed v4 findings

Visibly fixed in current source and not open here: Night quit roll uses `resignationRisk` and pay lateness (`labor-system.ts:765`); workers-comp premium is priced on covered share (`labor-payroll.ts:79`); `noticeEnablingTool` now has a live caller (`observe-views.ts:1853`).
