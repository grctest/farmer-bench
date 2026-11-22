# Findings and fixes (v3) — seasonal-hiring farmer

Severity-ranked findings from a fresh audit of current source and seed-1 probes. This scenario has no v1/v2 folder, so there are no inherited findings to status-check; cross-cutting residuals already tracked in sibling v3 audits are labelled `still-open` with their sibling IDs. All line citations were re-checked against current files. IDs match the stage docs and README index. Probe basis: `createRun({ seed: '1' })`, `createSession`, `invokeTool`, three interactive phases + reflection/Night per day; full-year NAV run; no live model provider.

## Findings at a glance (severity rank)

| ID | Severity | Status | Stage | Summary |
|---|---|---|---|---|
| SH-1 | High | NEW | 2 | Hire-market `seasonPhase` is caller-supplied, not calendar-derived. |
| SH-2 | High | NEW | 3 | Onboarding ramp is skill-gated and never elapses with days. |
| SH-3 | High | NEW | 1, 5 | Overdue wages vanish from the payable wall and `Observation.cashFlow`. |
| SH-4 | Medium | still-open (CF-5/CD-9) | 4 | Night quit roll ignores reported `resignationRisk` and pay lateness. |
| SH-5 | Medium | NEW | 7 | One hire does not raise `schedulableCrew` slots. |
| SH-6 | Medium | NEW | 1 | No consolidated per-worker pay/deadline readout; `get_worker_performance` needs an id. |
| SH-7 | Low | NEW | 5 | Comp premium based on partial pay amount and "any covered hand". |
| SH-8 | Info | NEW | 6 | Night emergencies only occur on explicit tool calls. |
| SH-9 | Info | still-open (CF-11) | 7 | No profitable fixed-seed staffed year; economics uncalibrated. |

---

## HIGH

### SH-1 (High, NEW) — market timing is a caller-supplied string

**Evidence.** `hire_worker` reads `seasonPhase` only from args, defaulting to `'normal'` (`src/farmbench/tools/registry/labor.ts:104-107`), and calls `hireMarketPoolSize`/`hireMarketCandidate`/`hireSurgeMultiplier` with it (`:120-141,251-262`); `get_hire_market` does the same (`:504-524`). No code derives the market phase from `state.clock.day`. The primitives are complete and seeded (`src/farmbench/engine/labour-management.ts:519-604,628-721`). By contrast the onboarding ramp *does* map day -> phase (`src/farmbench/engine/task-assignments.ts:137-157`). Probe: without passing `seasonPhase`, a harvest-week hire would price off-peak; passing `'harvest'` gave pool 7 and wage 2894c vs pool 12 / 2070c off-peak.

**Impact.** The persona's entire edge — hiring ahead of peaks and avoiding the crunch — is opt-in via a magic token the agent must guess. Default tool use silently gets off-peak everything, so timing is cosmetic unless the agent self-labels the phase.

**Exact fix.** Default `seasonPhase` from the calendar in both handlers (`onboardingPhaseForDay(state.clock.day)` or a shared `marketPhaseForDay`), keep an explicit arg as override; return `seasonPhase`/`isPeak` from `get_hire_market` and add it to `Observation`. Regression: harvest-week `get_hire_market()` with no phase arg must return a peak pool.

### SH-2 (High, NEW) — onboarding never elapses; skill decides everything

**Evidence.** `onboardingRampDays(worker, phase)` reads only `worker.skill >= 0.8` and returns a fixed 14/16 (`src/farmbench/engine/labour-ramp.ts:18-28`); `planChore` uses it as a boolean (`:711-719` of `src/farmbench/engine/task-assignments.ts`). It never reads `hiredDay`/`hiredYearIndex`. Probe: seed-1 market candidate (skill 0.95) hired with `onboardingDays: 0` and first chore `onboarding: false`; explicit skill-0.5 hire still `onboarding: true`, `effectiveHours: 5` for 4 requested, `workQuality: poor` on day 8.

**Impact.** Strong market hires skip the ramp entirely; weak hires are permanently slowed (this persona does not train). There is no day-based "riding the ramp" decision to time.

**Exact fix.** Add clock/hire-stamp inputs to the ramp helper, compute `remaining = max(0, window - elapsedDays)`, interpolate `ONBOARDING_HOURS_MULTIPLIER` and quality by remaining, and publish `rampDaysRemaining` in `hire_worker`, `assign_task` and `readiness.crew`. Regression: a skill-0.5 hire clears onboarding at day 14 without training.

### SH-3 (High, NEW) — the payroll deadline is invisible when it matters

**Evidence.** `upcomingObligationItems` drops any item whose due ordinal is `< start` (`src/farmbench/engine/finance/obligations-night.ts:63-75`). The payroll item uses `payrollDueDay`, stamped on the first accrual Night (`src/farmbench/engine/labor-system.ts:840-861`), so it is filtered out from the next day even with `overdue=true` (`:77-103`). The `payroll-now` fallback only applies when no due stamp exists, which is never the case once wages have accrued. Probe: `wagesPayableCents = 37000`, `payrollDueDay = 1`, day 4 -> `get_upcoming_obligations.items: []`, `totalCents: 0`, `overdueCents: 0`, `Observation.cashFlow.payableCents: 0`.

**Impact.** Contradicts `lat.md/finance.md#Obligations, tax, and bankruptcy`. The agent cannot see the compounding wage bill, so the high-severity finance alert never fires for payroll and the "pay on time" discipline has no in-loop feedback.

**Exact fix.** In `upcomingObligationItems`, emit a live `payroll-now` item whenever `wagesPayableCents > 0` regardless of the stored due date, with the current amount and `overdue = payrollOverdueDays > 0`; keep the deadline item for scheduling. Regression: a wage bill past its due day appears in cashFlow and raises the finance alert.

---

## MEDIUM

### SH-4 (Medium, still-open; large-crew CF-5 / crew-development CD-9) — risk reported != risk applied

**Evidence.** `resignationRisk`/`moraleBand` (`src/farmbench/engine/crew-morale.ts:3-15`) are consumed only by `workerPerformanceReport` (`src/farmbench/engine/worker-performance.ts:283-307`). The Night quit lottery uses a fixed `QUIT_PROBABILITY = 0.05` at `QUIT_MORALE_FLOOR = 15` (`src/farmbench/engine/labor-system.ts:70-73,722-744`) and never reads risk; `jobSatisfaction` ignores pay lateness (`src/farmbench/engine/labour-management.ts:54-69`).

**Impact.** `get_worker_performance` reports higher resignation risk for late pay, but late pay does not change quits. The "protect morale / pay on time to retain" lever is cosmetic in the decision signal. **Exact fix.** In the Night quit block compute `resignationRisk(fatigue, payrollOverdueDays > 0)` and gate the draw on `max(QUIT_PROBABILITY, risk)`; optionally fold lateness into `jobSatisfaction`. Add a late-vs-current-pay regression.

### SH-5 (Medium, NEW) — first hire adds hours but not a work-order slot

**Evidence.** `schedulableCrewSlots` returns `max(1, effectiveCrew - 1)` under a positive reserve (`src/farmbench/engine/scheduler/capacity.ts:213-226`); activation blocks a second binding at that count (`src/farmbench/tools/registry-work-order-activation.ts:663-672`). Probe: `crew 1 / schedulableCrew 1` before hire, `crew 2 / schedulableCrew 1` after one hire (crew hours 6 -> 12).

**Impact.** "Hire into depth before the peak" does not pay in concurrency until two hands are hired; related to large-crew NEW-V3-1 (crew floor) but a distinct slot-math effect. **Exact fix.** Make the reserve consume hours rather than a whole slot (return `effectiveCrew` after subtracting `reservePhaseShareHours` from `crewHours`), or document the two-hire threshold and expose `schedulableCrew` prominently. Add a one-hire/two-order regression.

### SH-6 (Medium, NEW) — no consolidated crew pay/deadline view

**Evidence.** `readiness.crew` exposes skill/fatigue/morale/performance/certs (`src/farmbench/engine/observe.ts:768-788`) but no accrued pay or payroll state; `get_worker_performance` with no `workerId` returns an empty readout (probe). SH-3 removes the fallback payable wall. **Exact fix.** Add `payAccruedCents`, `payrollOverdueDays`, `onboarding`/`rampDaysRemaining` to `CrewReadinessObservation` and let `get_worker_performance` default to all employed hands.

---

## LOW / INFO

### SH-7 (Low, NEW) — approximate comp premium on partial pay runs
`premiumCents = workersCompPremiumCents(amountCents)` gated on `coveredHands > 0` (`src/farmbench/tools/registry/labor-payroll.ts:50-60`): a partial payment underpays the premium and the rate ignores how many hands are covered. **Fix:** price on the covered share of the wage bill, e.g. `min(amountCents, sum(covered workers' payAccruedCents))`, with a mixed-coverage regression.

### SH-8 (Info, NEW) — emergencies are manual-only
`resolveNightEmergency` is referenced only by its tool (`src/farmbench/engine/labour-management.ts:155-162`, `src/farmbench/tools/registry/labor.ts:1061-1244+`); no Night pass generates a hazard or draws the bond automatically. The covered/uncovered paths themselves are fully functional (probe: covered `burst_pipe` posted 12000c and reduced bond 100000 -> 88000). **Fix:** add a seeded Night hazard pass that calls the resolver against `state.labourReserve`, or document the tools as manual-only in `lat.md/machinery-labor.md`.

### SH-9 (Info, still-open; large-crew CF-11) — no profitable staffed reference
Seed-1 full-year probe with two skilled hires ended NAV 17,456,636 from 26,575,904 (~-$91k), cash 0, wages payable 96,000c unpaid at day 365. `README.md:3-7` and `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` confirm economics are uncalibrated and no profitable fixed-seed crew result exists. **Fix:** after calibration, publish a seed-1 365-day staffed-crew NAV reference; benchmark gap, not a handler defect.

---

## What is verified FIXED / working (no action needed)

- Hire market read and candidate binding: `get_hire_market`, `hireMarketPoolSize`, `hireMarketCandidate`, `hireSurgeMultiplier` (stage 2) — real, seeded, exposed.
- Hiring cost and surge ledger posting, urgency premium when owner unavailable (stages 2, 6).
- `assign_task` real state mutation: hours, pay, fatigue, morale, work quality, onboarding flag (stage 3).
- Morale drift and Night quit/notice mechanics as mechanics (stage 4); the *risk coupling* is SH-4.
- Payroll accrual, `pay_payroll` settlement, due-day aging, compounding late penalty, comp premium and injury claims (stage 5) — all post real ledger lines.
- `set_labour_reserve` and covered/uncovered emergency settlement (stage 6) — real ledger and stock/product effects.
- Crew capacity scales with headcount for crew *hours*; hire-first gating and `crewHint` reach the agent (stages 1, 7).
